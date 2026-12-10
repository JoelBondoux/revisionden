import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  mkdtempSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const workflow = readFileSync(new URL('../.github/workflows/e2e.yml', import.meta.url), 'utf8');

function job(name) {
  const start = workflow.search(new RegExp(`^ {2}${name}:$`, 'm'));
  assert.notEqual(start, -1, `e2e.yml has a "${name}" job`);
  const rest = workflow.slice(start + 1);
  const next = rest.search(/^ {2}[a-z0-9-]+:$/m);
  return next === -1 ? rest : rest.slice(0, next);
}

test('the end-to-end suite runs on pull requests into dev, staging and main', () => {
  assert.match(workflow, /pull_request:\n\s+branches: \[dev, staging, main\]/);
});

test('the web app is built once and shared with every shard as an artifact', () => {
  const build = job('build');
  assert.match(build, /pnpm --filter @revisionden\/web build/);
  assert.match(build, /actions\/upload-artifact@v4/);
  assert.match(build, /name: web-dist/);
  const e2e = job('e2e');
  assert.match(e2e, /needs: build/);
  assert.match(e2e, /actions\/download-artifact@v4/);
  assert.match(e2e, /name: web-dist/);
  assert.doesNotMatch(e2e, /@revisionden\/web build/);
});

test('the suite is sharded across parallel jobs with the same browser setup', () => {
  const e2e = job('e2e');
  assert.match(e2e, /shard: \[1, 2, 3, 4\]/);
  assert.match(e2e, /--shard=\$\{\{ matrix\.shard \}\}\/4/);
  assert.match(e2e, /playwright install --with-deps chromium/);
  assert.match(e2e, /fail-fast: false/);
});

test('one summary check passes only when every shard passed, so it can be required', () => {
  const result = job('e2e-result');
  assert.match(result, /needs: \[build, e2e, contrast\]/);
  assert.match(result, /if: always\(\)/);
  assert.match(result, /needs\.e2e\.result/);
  assert.match(result, /needs\.contrast\.result/);
});

test('the contrast sweep (tier 1) runs once on the shared build, not in every shard (W21)', () => {
  const contrast = job('contrast');
  assert.match(contrast, /needs: build/);
  assert.match(contrast, /actions\/download-artifact@v4/);
  assert.match(contrast, /name: web-dist/);
  assert.doesNotMatch(contrast, /@revisionden\/web build/);
  assert.match(contrast, /tests\/contrast-sweep\.spec\.ts/);
  assert.match(contrast, /--grep @contrast /);
  assert.match(job('e2e'), /--grep-invert @contrast/);
});

const painted = readFileSync(
  new URL('../.github/workflows/contrast-painted.yml', import.meta.url),
  'utf8',
);

test('the painted sweep fails a pull request on new or fixed rows again, now the list is made from CI (W21b, decision 0012)', () => {
  // W21c made pull requests report-only while the list came from a developer's machine; the list
  // is now made from CI runs, so every run blocks and there is nothing for a caller to switch.
  assert.doesNotMatch(painted, /continue-on-error/);
  assert.doesNotMatch(painted, /inputs\.blocking/);
  assert.match(painted, /workflow_call:\n/);
  // Every run that found something keeps its report and lists the new and fixed rows.
  assert.match(painted, /id: sweep/);
  // A blocking run that fails still writes its summary and keeps its report: without a status
  // function GitHub adds success(), which would skip both (Codex on train #407).
  assert.equal(
    (painted.match(/if: \$\{\{ !cancelled\(\) && steps\.sweep\.outcome == 'failure' \}\}/g) ?? [])
      .length,
    2,
  );
  assert.match(painted, /GITHUB_STEP_SUMMARY/);
});

test('the nightly painted sweep covers every variant, sharded wider; other runs are standard only (W21b)', () => {
  // Nightly, or a pull request labelled contrast-variants: colour-blind palette and each reading
  // tint, on 12 shards. Style pull requests and the staging gate: standard palette, on 4.
  const full =
    "(github.event_name == 'schedule' || contains(github.event.pull_request.labels.*.name, 'contrast-variants'))";
  assert.match(painted, /schedule:/);
  assert.ok(painted.includes(`CONTRAST_VARIANTS: \${{ ${full} && '1' || '' }}`), 'variants');
  assert.ok(
    painted.includes(
      `fromJSON(${full} && '[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]' || '[1, 2, 3, 4]')`,
    ),
    '12 shards',
  );
  assert.ok(
    painted.includes(`--shard=\${{ matrix.shard }}/\${{ ${full} && 12 || 4 }}`),
    'the shard count matches',
  );
  assert.match(painted, /types: \[opened, synchronize, reopened, labeled\]/);
  assert.match(painted, /workflow_call:/);
  assert.match(painted, /CONTRAST_SWEEP: '1'/);
});

test('the painted sweep prints what CI found, so the known list is made from CI (W21b)', () => {
  assert.match(painted, /CONTRAST_RECORD: '1'/);
  assert.match(painted, /echo "CONTRAST-RESULT \$\(basename "\$f"\)"/);
  assert.match(painted, /echo "CONTRAST-END"/);
  assert.ok(
    painted.includes('e2e/test-results/contrast/diff-tier2-*.json'),
    'only the differences',
  );
  // A change to the sweep itself runs it too.
  for (const path of [
    'e2e/tests/contrast-sweep.spec.ts',
    'e2e/tests/contrast-known.json',
    'e2e/tests/support/painted.ts',
    'e2e/tests/support/contrastRecord.ts',
    '.github/workflows/contrast-painted.yml',
  ])
    assert.ok(painted.includes(`- '${path}'`), `runs on changes to ${path}`);
});

test('every Playwright system install in the painted sweep first drops the runner image Microsoft apt source (G12)', () => {
  // ubuntu-26.04 images list packages.microsoft.com, whose apt release file is no longer signed,
  // so `playwright install --with-deps` (apt-get update) can fail on it (shard 11, run 45960273528).
  assert.ok(painted.includes('playwright install --with-deps'));
  const steps = painted.split(/\n(?= {6}- )/);
  steps.forEach((s, i) => {
    if (!s.includes('playwright install --with-deps')) return;
    // scripts/apt-sources.sh drops it (G12) and makes sure an Ubuntu source is left (G20).
    assert.match(steps[i - 1], /- name: Check the apt sources/);
    assert.match(steps[i - 1], /run: bash scripts\/apt-sources\.sh$/m);
  });
});

test('every Playwright system install first drops the runner image Microsoft apt source (G12)', () => {
  // ubuntu-26.04 images list packages.microsoft.com, whose apt release file is no longer signed,
  // so `playwright install --with-deps` (apt-get update) can fail on it.
  const installs = [...workflow.matchAll(/playwright install --with-deps/g)];
  assert.ok(installs.length > 0);
  const steps = workflow.split(/\n(?= {6}- )/);
  steps.forEach((s, i) => {
    if (!s.includes('playwright install --with-deps')) return;
    // scripts/apt-sources.sh drops it (G12) and makes sure an Ubuntu source is left (G20).
    assert.match(steps[i - 1], /- name: Check the apt sources/);
    assert.match(steps[i - 1], /run: bash scripts\/apt-sources\.sh$/m);
  });
});

const allWorkflows = () => {
  const dir = new URL('../.github/workflows/', import.meta.url);
  return readdirSync(dir)
    .filter((f) => f.endsWith('.yml'))
    .map((f) => ({ name: f, text: readFileSync(new URL(f, dir), 'utf8') }));
};

test('every Playwright system install in every workflow is retried with a time limit per attempt, so a flaky or stalled apt mirror does not fail the run (G15, G17)', () => {
  // security.ubuntu.com sometimes drops the connection mid-download ("Could not wait for server
  // fd", apt exit 100), failing `playwright install --with-deps` (staging release #588, train #601).
  let installs = 0;
  for (const { name, text } of allWorkflows()) {
    for (const line of text.split('\n').filter((l) => l.includes('playwright install'))) {
      installs += 1;
      assert.match(
        line,
        /run: bash scripts\/retry\.sh 3 20 --timeout 240 --before-retry 'bash scripts\/apt-unstick\.sh; bash scripts\/apt-sources\.sh' pnpm --filter @revisionden\/e2e exec playwright install --with-deps chromium$/,
        `${name}: ${line.trim()}`,
      );
    }
  }
  assert.ok(installs >= 3, `found ${installs} Playwright installs`);
});

test('the retry helper reruns a failing command until it passes, and gives up after the last attempt (G15)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'retry-'));
  const script = new URL('./retry.sh', import.meta.url).pathname;
  const counter = join(dir, 'n');
  // Fails on the first two runs, passes on the third.
  const flaky = `n=$(cat ${counter} 2>/dev/null || echo 0); n=$((n+1)); echo $n > ${counter}; [ $n -ge 3 ]`;
  execFileSync('bash', [script, '3', '0', 'bash', '-c', flaky], { stdio: 'pipe' });
  assert.equal(readFileSync(counter, 'utf8').trim(), '3');

  writeFileSync(counter, '0');
  const always = `n=$(cat ${counter}); echo $((n+1)) > ${counter}; exit 7`;
  assert.throws(
    () => execFileSync('bash', [script, '2', '0', 'bash', '-c', always], { stdio: 'pipe' }),
    (error) => error.status === 7,
  );
  assert.equal(readFileSync(counter, 'utf8').trim(), '2');
});

test('before every Playwright system install, apt fetches from the runner Azure mirror and retries each file (G15)', () => {
  // On a bad day security.ubuntu.com refuses one runner for minutes (shard 1/4 on #603: three
  // whole-install retries all failed on the same font packages), so retrying the install is not
  // enough. The runner's own mirror, azure.archive.ubuntu.com, carries the same pockets.
  for (const { name, text } of allWorkflows()) {
    const steps = text.split(/\n(?= {6}- )/);
    steps.forEach((s, i) => {
      if (!s.includes('playwright install --with-deps')) return;
      const before = steps.slice(Math.max(0, i - 3), i).join('\n');
      assert.match(before, /- name: Fetch Ubuntu packages from the runner mirror/, name);
      assert.match(before, /security\\?\.ubuntu\\?\.com.*azure\.archive\.ubuntu\.com/, name);
      assert.match(before, /Acquire::Retries "5"/, name);
      // A stalled connection hangs apt instead of failing it; make apt give up after 30s (G17).
      assert.match(before, /Acquire::http::Timeout "30"/, name);
      // A stopped attempt can leave root's apt-get running (timeout's signal may not reach it
      // through sudo); the retry waits up to 120s for the dpkg lock instead of failing on it (G17).
      assert.match(before, /DPkg::Lock::Timeout "120"/, name);
      // AWS-hosted runners list a per-region EC2 mirror in /etc/apt/apt-mirrors.txt that ran at
      // 24 kB/s on #691 (contrast shard 3/4); the Azure mirror ran at 1.6 MB/s there (G18).
      assert.match(
        before,
        /ec2\\?\.archive\\?\.ubuntu\\?\.com#http:\/\/azure\.archive\.ubuntu\.com/,
        name,
      );
      assert.match(before, /\/etc\/apt\/apt-mirrors\.txt/, name);
    });
  }
});

test('the retry helper ends an attempt that runs past --timeout and retries it, so a stalled download cannot hang the job (G17)', () => {
  // 2026-12-08: shards were cancelled at the 15-minute job limit with apt stuck mid-download
  // ("Get: ... libasound2t64"); a hang is not a failure, so retry.sh never retried.
  const dir = mkdtempSync(join(tmpdir(), 'retry-timeout-'));
  const script = new URL('./retry.sh', import.meta.url).pathname;
  const counter = join(dir, 'n');
  // Hangs on the first run, passes on the second.
  const stallsOnce = `n=$(cat ${counter} 2>/dev/null || echo 0); n=$((n+1)); echo $n > ${counter}; [ $n -ge 2 ] || sleep 30`;
  const started = Date.now();
  execFileSync('bash', [script, '2', '0', '--timeout', '1', 'bash', '-c', stallsOnce], {
    stdio: 'pipe',
  });
  assert.equal(readFileSync(counter, 'utf8').trim(), '2');
  assert.ok(Date.now() - started < 15000, 'the stalled attempt was cut off');

  writeFileSync(counter, '0');
  const alwaysStalls = `n=$(cat ${counter}); echo $((n+1)) > ${counter}; sleep 30`;
  assert.throws(
    () =>
      execFileSync('bash', [script, '2', '0', '--timeout', '1', 'bash', '-c', alwaysStalls], {
        stdio: 'pipe',
      }),
    (error) => error.status === 124,
  );
  assert.equal(readFileSync(counter, 'utf8').trim(), '2');
});

test('the retry helper runs --before-retry between attempts only, so a stopped attempt can be cleared up first (G18)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'retry-before-'));
  const script = new URL('./retry.sh', import.meta.url).pathname;
  const counter = join(dir, 'n');
  const log = join(dir, 'log');
  const failsTwice = `n=$(cat ${counter} 2>/dev/null || echo 0); n=$((n+1)); echo $n > ${counter}; echo try$n >> ${log}; [ $n -ge 3 ]`;
  execFileSync(
    'bash',
    [
      script,
      '3',
      '0',
      '--timeout',
      '5',
      '--before-retry',
      `echo clean >> ${log}`,
      'bash',
      '-c',
      failsTwice,
    ],
    { stdio: 'pipe' },
  );
  assert.deepEqual(readFileSync(log, 'utf8').trim().split('\n'), [
    'try1',
    'clean',
    'try2',
    'clean',
    'try3',
  ]);
});

test('apt-unstick kills a leftover apt, repairs dpkg and moves apt (sources and mirror list) to another Ubuntu mirror (G18)', () => {
  // Merge batch #690: a stopped attempt left root's apt-get (pid 2656) stuck on a stalled
  // us-east-1.ec2.archive.ubuntu.com download, holding the dpkg lock, so both retries failed.
  const dir = mkdtempSync(join(tmpdir(), 'unstick-'));
  const script = new URL('./apt-unstick.sh', import.meta.url).pathname;
  writeFileSync(join(dir, 'ubuntu.sources'), 'URIs: mirror+file:/etc/apt/apt-mirrors.txt\n');
  const mirrors = join(dir, 'apt-mirrors.txt');
  writeFileSync(mirrors, 'http://us-east-1.ec2.archive.ubuntu.com/ubuntu/\tpriority:1\n');
  const calls = join(dir, 'calls');
  const fake = join(dir, 'fake-sudo');
  // Logs every command; runs sed for real so the mirror rewrite can be checked.
  writeFileSync(
    fake,
    `#!/usr/bin/env bash\necho "$*" >> ${calls}\n[ "$1" = sed ] && "$@"\nexit 0\n`,
  );
  execFileSync('chmod', ['+x', fake]);
  execFileSync('bash', [script, dir], { env: { ...process.env, SUDO: fake } });
  const ran = readFileSync(calls, 'utf8');
  assert.match(ran, /pkill -9 -x apt-get/);
  // The pattern must not match pkill's own command line, or pkill kills itself (#691 log).
  assert.match(ran, /pkill -9 -f \/usr\/lib\/apt\/method\[s\]\//);
  assert.match(ran, /dpkg --configure -a/);
  const after = readFileSync(mirrors, 'utf8');
  assert.doesNotMatch(after, /ec2\.archive/);
  assert.match(after, /http:\/\/azure\.archive\.ubuntu\.com\/ubuntu\//);
  // A second stall, now on the Azure mirror, moves on to the main archive.
  execFileSync('bash', [script, dir], { env: { ...process.env, SUDO: fake } });
  assert.match(readFileSync(mirrors, 'utf8'), /http:\/\/archive\.ubuntu\.com\/ubuntu\//);
});

function aptSources(files, osRelease = 'VERSION_CODENAME=resolute\n') {
  const dir = mkdtempSync(join(tmpdir(), 'apt-sources-'));
  mkdirSync(join(dir, 'sources.list.d'));
  for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text);
  writeFileSync(join(dir, 'os-release'), osRelease);
  const script = new URL('./apt-sources.sh', import.meta.url).pathname;
  const out = execFileSync('bash', [script, dir], {
    env: { ...process.env, SUDO: '', OS_RELEASE: join(dir, 'os-release') },
    encoding: 'utf8',
  });
  const added = join(dir, 'sources.list.d', 'ci-ubuntu.sources');
  return { dir, out, added: existsSync(added) ? readFileSync(added, 'utf8') : undefined };
}

const microsoft = 'Types: deb\nURIs: https://packages.microsoft.com/ubuntu/26.04/prod\n';
const ubuntuMirror = 'Types: deb\nURIs: mirror+file:/etc/apt/apt-mirrors.txt\nSuites: resolute\n';

test('apt-sources adds the Azure Ubuntu mirror when the runner has no Ubuntu apt source (G20)', () => {
  // Trains #769 and #772 (image 20261207.23.1): apt-get update fetched nothing at all, not even
  // the mirror list, so every font package was "Unable to locate" in all three attempts.
  const { dir, out, added } = aptSources({ 'sources.list.d/microsoft-prod.sources': microsoft });
  assert.ok(
    !existsSync(join(dir, 'sources.list.d/microsoft-prod.sources')),
    'Microsoft source dropped (G12)',
  );
  assert.match(out, /::warning::No Ubuntu apt source/);
  assert.match(added, /^URIs: http:\/\/azure\.archive\.ubuntu\.com\/ubuntu\/$/m);
  assert.match(added, /^Suites: resolute resolute-updates resolute-backports resolute-security$/m);
  assert.match(added, /^Components: main restricted universe multiverse$/m);
  assert.match(added, /^Signed-By: \/usr\/share\/keyrings\/ubuntu-archive-keyring\.gpg$/m);
});

test('apt-sources leaves a working Ubuntu source alone, even in a file that also lists Microsoft (G20)', () => {
  const { dir, added } = aptSources({
    'sources.list.d/ubuntu.sources': ubuntuMirror + '\n' + microsoft,
    'apt-mirrors.txt': 'http://azure.archive.ubuntu.com/ubuntu/\tpriority:1\n',
  });
  assert.equal(added, undefined);
  assert.ok(
    existsSync(join(dir, 'sources.list.d/ubuntu.sources')),
    'never deletes the Ubuntu sources',
  );
});

test('apt-sources treats an empty mirror list as no Ubuntu source (G20)', () => {
  const { added } = aptSources({
    'sources.list.d/ubuntu.sources': ubuntuMirror,
    'apt-mirrors.txt': '',
  });
  assert.match(added, /azure\.archive\.ubuntu\.com/);
});

test('apt-sources ignores commented-out Ubuntu lines (G20)', () => {
  const { added } = aptSources({
    'sources.list': '# deb http://archive.ubuntu.com/ubuntu resolute main\n',
  });
  assert.match(added, /azure\.archive\.ubuntu\.com/);
});
