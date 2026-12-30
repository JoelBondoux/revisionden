import { Fragment, useEffect, useRef, useState } from 'react';
import { useHeldStatus } from './drag';
import { balance, type LearnItem } from '@revisionden/core';
import { createScene, type Scene } from './BalanceScene';
import './balance.css';

type Step = Extract<LearnItem, { type: 'balance' }>;
const weight = 6;
const start = (bags: number, cubes: number): balance.Scale => ({
  L: { bags, cubes },
  R: { bags: 0, cubes: bags * weight + cubes },
});
const first = start(3, 0),
  second = start(4, 7),
  check = start(1, 0);
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = (ms: number) => wait(reduced() ? Math.min(ms, 80) : ms);
const sides = ['L', 'R'] as const;
type Counts = ReturnType<Scene['counts']>;
const lighter = (c: Counts) => (c.diff > 0 ? 'left' : 'right');
const heavier = (c: Counts) => (c.diff > 0 ? 'right' : 'left');
const describe = (c: Counts) => {
  const d = (n: balance.Pan) =>
    [
      n.bags ? `${n.bags} bag${n.bags > 1 ? 's' : ''}` : '',
      n.cubes ? `${n.cubes} cube${n.cubes > 1 ? 's' : ''}` : '',
    ]
      .filter(Boolean)
      .join(' and ') || 'nothing';
  return `Balance scale. Left pan: ${d(c.L)}. Right pan: ${d(c.R)}. ${c.diff ? `Tipped, heavier on the ${heavier(c)}.` : 'Level.'}`;
};
const OOPS = [
  (c: Counts) =>
    `Clonk! The ${heavier(c)} side's heavier now. Whatever you do to one side, do to the other.`,
  (c: Counts) => `Whoa, it's lurched to the ${heavier(c)}. Even it up and it'll settle down.`,
  (c: Counts) =>
    `The scale is sulking. Too much on the ${heavier(c)}. Same off both sides keeps it happy.`,
];
const LEAN = (c: Counts) =>
  `Ooh, it's leaning. The ${lighter(c)} side is lighter now. Take the same off the ${heavier(c)} as well?`;

/** The marked queue only mounts after this local sequence has ended. */
export function BalanceStep({ steps, onFinish }: { steps: Step[]; onFinish: () => void }) {
  const [index, setIndex] = useState(0);
  const held = useHeldStatus<HTMLDivElement>(index);
  useEffect(() => {
    held.ref.current?.querySelector('h2')?.focus();
  }, [index, held.ref]);
  const next = () => setIndex((i) => i + 1);
  const source = steps[index - 1]?.source;
  return (
    <div className="balance" ref={held.ref} onPointerDownCapture={held.onPointerDownCapture}>
      {index === 0 ? (
        <ScalePuzzle key="intro" mode="intro" next={next} />
      ) : index > steps.length ? (
        <ScalePuzzle key="check" mode="check" next={onFinish} />
      ) : source === balance.BALANCE_SOURCES[2] ? (
        <Written next={next} />
      ) : (
        <ScalePuzzle
          key={source}
          mode={source === balance.BALANCE_SOURCES[0] ? 'first' : 'second'}
          next={next}
        />
      )}
    </div>
  );
}

const prompts = {
  intro: "Every bag holds the same secret number of cubes. We'll call it x. Go on, poke the scale.",
  first: 'Can you get one bag on its own, and keep the scale level?',
  second: 'Those 7 loose cubes are hiding the answer. Clear them off without tipping the scale.',
  check: 'One bag, 6 cubes, perfectly level. Go on, open the bag.',
};
const titles = {
  intro: "What's in the bag?",
  first: 'What does one bag weigh?',
  second: 'Find the weight of one bag',
  check: "Let's check",
};
const cleared = 'Loose cubes gone, still level: 4x = 24. Now get one bag on its own.';
function ScalePuzzle({ mode, next }: { mode: keyof typeof prompts; next: () => void }) {
  const mount = useRef<HTMLDivElement>(null);
  const scene = useRef<Scene | null>(null);
  const isSecond = mode === 'second',
    intro = mode === 'intro',
    reveal = mode === 'check';
  const init = isSecond ? second : reveal ? check : first;
  const [state, setState] = useState(init);
  const [message, say] = useState(prompts[mode]);
  const [phase, setPhase] = useState<'play' | 'free' | 'busy' | 'grouped' | 'done'>('play');
  const [hint, setHint] = useState(false);
  const [sliding, setSliding] = useState(false);
  const [target, setTarget] = useState(0);
  const desired = useRef(0);
  const jokes = useRef(0);
  function update(sc: Scene) {
    const c = sc.counts();
    sc.label(describe(c));
    setState(c);
    return c;
  }
  async function win(sc: Scene) {
    sc.busy = true;
    sc.drag = false;
    await sc.settled();
    sc.svg.classList.add('static');
    sc.sparkle(190, 68, 14, 70);
    sc.setMood('cheer', 2200);
    say(
      isSecond
        ? 'x = 6 again. Check: 4 × 6 + 7 = 31.'
        : 'There it is. One bag balances 6 cubes, so x = 6. Check: 3 × 6 = 18.',
    );
    setPhase('done');
  }
  useEffect(() => {
    const sc = createScene(
      mount.current!,
      init,
      { drag: !intro && !reveal, poke: intro },
      {
        random: Math.random,
        now: () => performance.now(),
        frameAt: (cb) => requestAnimationFrame(cb),
        sleep,
        reduced: reduced(),
        weight,
      },
    );
    scene.current = sc;
    if (reveal)
      sc.svg.addEventListener('click', (e) => {
        if (e.target instanceof Element && e.target.closest('.bag')) void act('open');
      });
    update(sc);
    sc.onChange = () => {
      const c = update(sc);
      setHint(false);
      if (balance.solved(c, weight)) {
        void win(sc);
        return;
      }
      const canonical =
        !c.diff && c.L.bags === init.L.bags && !c.R.bags && c.L.cubes <= init.L.cubes;
      setPhase(canonical ? 'play' : 'free');
      if (c.diff) {
        sc.setMood('wince', 900);
        say(Math.abs(c.diff) <= 2 ? LEAN(c) : OOPS[jokes.current++ % OOPS.length]!(c));
      } else {
        sc.setMood('cheer', 800);
        if (canonical) {
          desired.current = init.L.cubes - c.L.cubes;
          setTarget(desired.current);
        }
        say(
          !canonical
            ? 'Both sides weigh the same. Put it all back to try the guided moves.'
            : isSecond && !c.L.cubes
              ? cleared
              : 'Level again. Both sides weigh the same.',
        );
      }
    };
    return () => {
      sc.dispose();
      scene.current = null;
    };
  }, [init, intro, reveal, isSecond]);
  async function slide(value: number) {
    const sc = scene.current!;
    desired.current = value;
    setTarget(value);
    setHint(false);
    if (sc.busy) return;
    sc.busy = true;
    setSliding(true);
    while (scene.current === sc) {
      const c = sc.counts(),
        n = init.L.cubes - c.L.cubes;
      if (n === desired.current) break;
      const remove = n < desired.current;
      const goal = balance.take(init, n + (remove ? 1 : -1));
      if (!goal) break;
      for (const side of sides) {
        if (goal[side].cubes < c[side].cubes)
          sc.send(
            sc
              .onSide(side)
              .filter((i) => i.kind === 'cube')
              .pop()!,
            { from: side },
            { dur: side === 'L' ? 520 : 560, spin: side === 'L' ? 40 : -40 },
          );
        else
          sc.send(sc.items.filter((i) => i.home.side === 'T' && i.kind === 'cube').pop()!, side, {
            dur: 480,
          });
      }
      update(sc);
      await sleep(170);
    }
    sc.busy = false;
    setSliding(false);
    const c = update(sc);
    say(
      c.L.cubes
        ? balance.equation(c, weight) + '. Both sides changed by the same amount.'
        : cleared,
    );
    if (!c.L.cubes) sc.setMood('cheer', 900);
  }
  async function act(action: 'wrong' | 'split' | 'keep' | 'reset' | 'open') {
    const sc = scene.current!;
    if (sc.busy) return;
    sc.busy = true;
    setPhase('busy');
    setHint(false);
    const groups = init.L.bags;
    if (action === 'open') {
      await openBag(sc);
      say('Exactly 6. Told you.');
      setPhase('done');
      return;
    }
    if (action === 'wrong') {
      const side = isSecond ? 'L' : 'R';
      const pieces = isSecond
        ? sc.onSide(side).filter((i) => i.kind === 'cube')
        : sc.onSide(side).slice(-3);
      pieces.forEach((it, k) =>
        sc.send(
          it,
          { from: side },
          { dur: isSecond ? 480 : 520, delay: k * (isSecond ? 35 : 70), spin: isSecond ? 60 : 50 },
        ),
      );
      const c = update(sc);
      await sleep(isSecond ? 780 : 680);
      sc.clatter(c.diff > 0 ? 'R' : 'L');
      say(
        isSecond
          ? 'Whoa. The right side dropped like a stone. Take the same off both sides and it stays put.'
          : 'Clonk! Lighter on the right, so the bags win. Whatever you do to one side, do to the other.',
      );
      await wait(2600);
      pieces.forEach((it, k) => sc.send(it, side, { dur: 520, delay: k * 50 }));
      update(sc);
      await sc.flown();
      await sc.settled();
      say('There, back how it was. Try a move that treats both sides the same.');
    } else if (action === 'reset') {
      sc.items.forEach((it, i) => {
        const side = i < init.L.bags + init.L.cubes ? 'L' : 'R';
        if (it.home.side !== side) sc.send(it, side, { dur: 480 });
      });
      await sc.flown();
      update(sc);
      setTarget(0);
      desired.current = 0;
      say('All back. Fresh start.');
    } else if (action === 'split' && balance.split(sc.counts(), groups, weight)) {
      say((isSecond ? 'Four' : 'Three') + ' equal groups on each side…');
      sc.mode.L = sc.mode.R = groups;
      sc.relayout('L', { dur: 520, stagger: 60, arc: 14 });
      sc.relayout('R', { dur: 520, stagger: 22, arc: 14 });
      await sleep(groups * 160 + 700);
      await sc.flown();
      say(
        'Every group on the left balances a group on the right. So what can you take away, and still keep it level?',
      );
      sc.busy = false;
      setPhase('grouped');
      return;
    } else if (action === 'keep') {
      for (let g = groups - 1; g >= 1; g--) {
        for (const side of sides)
          sc.onSide(side)
            .filter((it) => it.group === g)
            .forEach((it) =>
              sc.send(
                it,
                { from: side },
                { dur: 660, spin: side === 'L' ? -40 : 40, noRelayout: true },
              ),
            );
        update(sc);
        await sleep(330);
      }
      await sc.flown();
      sc.mode.L = sc.mode.R = 0;
      for (const side of sides) sc.relayout(side, { dur: 420 });
      await sc.flown();
      if (balance.solved(update(sc), weight)) return win(sc);
    }
    sc.busy = false;
    setPhase('play');
  }
  const done = phase === 'done';
  return (
    <>
      <div className="card">
        {!reveal && (
          <p className="hand">
            {intro
              ? 'Linear equations · hands-on start'
              : 'Puzzle ' + (isSecond ? 2 : 1) + ' of ' + balance.BALANCE_SOURCES.length}
          </p>
        )}
        <h2 tabIndex={-1}>{titles[mode]}</h2>
        {!intro && !reveal && (
          <p className="eq" aria-live="polite">
            {balance.equation(state, weight)}
          </p>
        )}
        <div className="stage">
          <div ref={mount} />
          {reveal && done && <div className="stamp">It clicks!</div>}
        </div>
        <p
          className={
            'say ' +
            (hint
              ? 'say--hint'
              : done
                ? 'say--yay'
                : balance.difference(state, weight)
                  ? 'say--oops'
                  : '')
          }
          role="status"
        >
          {hint ? (
            <>
              <b>Hint:</b>{' '}
              {phase === 'free'
                ? 'Put it all back to start from the original equation.'
                : state.L.cubes
                  ? 'Undo the addition. Take ' +
                    state.L.cubes +
                    (state.L.cubes === 1 ? ' cube' : ' cubes') +
                    ' off each side.'
                  : 'Split both sides into ' +
                    state.L.bags +
                    ' equal groups so each group on the left has one bag.'}
            </>
          ) : (
            message
          )}
        </p>
      </div>
      {intro && (
        <>
          <p>
            The scale is level, so both sides weigh the same. Keep it level and it'll give the
            secret away.
          </p>
          <p>Three quick puzzles, then the usual questions.</p>
        </>
      )}
      {reveal && done && (
        <div className="card reveal">
          <Stars />
          <p>Doing the same operation on both sides of an equation keeps the scale level.</p>
          <div className="checks" aria-label="Checking x = 6 in 7x − 4 = 3x + 20">
            <span>7 × 6 − 4 = 38</span>
            <span>3 × 6 + 20 = 38</span>
          </div>
          <p>These three puzzles all gave x = 6. Check each new equation for yourself.</p>
        </div>
      )}
      <div className="moves">
        {phase === 'busy' ? null : intro || done ? (
          <button className="primary" onClick={next}>
            {intro ? "Let's find out" : reveal ? 'Try one yourself' : 'Next puzzle'}
          </button>
        ) : reveal ? (
          <button className="primary" onClick={() => act('open')}>
            Open the bag
          </button>
        ) : phase === 'grouped' ? (
          <button onClick={() => act('keep')}>Keep one group on each side</button>
        ) : (
          <>
            {phase === 'free' ? (
              <button onClick={() => act('reset')}>Put it all back</button>
            ) : (
              <>
                {isSecond && (
                  <label className="slider">
                    <span>
                      Take cubes off <b>both</b> sides: <b>{target}</b>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={7}
                      value={target}
                      aria-valuetext={
                        target + ' cube' + (target === 1 ? '' : 's') + ' off each side'
                      }
                      onChange={(e) => slide(Number(e.target.value))}
                    />
                  </label>
                )}
                {!state.L.cubes && (
                  <button disabled={sliding} onClick={() => act('split')}>
                    Split both sides into {init.L.bags} groups
                  </button>
                )}
                {(!isSecond || state.L.cubes > 0) && (
                  <button disabled={sliding} onClick={() => act('wrong')}>
                    {isSecond
                      ? 'Sweep ' +
                        state.L.cubes +
                        (state.L.cubes === 1 ? ' cube' : ' cubes') +
                        ' off the left only'
                      : 'Lift 3 cubes off the right'}
                  </button>
                )}
              </>
            )}
            <button disabled={sliding} aria-pressed={hint} onClick={() => setHint(!hint)}>
              Hint
            </button>
            {!isSecond && phase === 'play' && (
              <p className="tip">Or drag cubes and bags off the pans yourself.</p>
            )}
          </>
        )}
      </div>
    </>
  );
}

async function openBag(sc: Scene) {
  const bag = sc.onSide('L')[0]!;
  const tag = bag.el.querySelector('.tag');
  if (tag && !reduced())
    await tag.animate(
      [
        { transform: 'translate(13px,-17px) rotate(14deg) scaleX(1)' },
        { transform: 'translate(13px,-17px) rotate(14deg) scaleX(0)' },
      ],
      { duration: 220 },
    ).finished;
  sc.openLook(bag);
  sc.kick(-30);
  await sleep(260);
  for (let i = 0; i < weight; i++) {
    const cube = sc.add('cube', 'T');
    cube.home = { side: 'L' };
    bag.w -= 1;
    cube.x = bag.x;
    cube.y = bag.y - 26;
    sc.send(cube, 'L', { from: [bag.x, bag.y - 26], dur: 520, arc: 46, spin: 90, keep: true });
    await sleep(170);
  }
  sc.send(bag, { from: 'L', rot: 78 }, { dur: 560, arc: 24 });
  await sc.flown();
  await sc.settled();
  sc.label('Balance scale. Left pan: 6 cubes, out of the bag. Right pan: 6 cubes. Level.');
  sc.sparkle(190, 110, 20, 110);
  sc.setMood('cheer', 2600);
}
function Stars() {
  return (
    <div className="stars" role="img" aria-label="3 stars">
      {[1, 2, 3].map((i) => (
        <svg key={i} viewBox="-24 -24 48 48" aria-hidden="true">
          <path
            d="M0 -20 L6 -6 L21 -6 L9 3 L13 18 L0 9 L-13 18 L-9 3 L-21 -6 L-6 -6 Z"
            fill="var(--hi)"
            stroke="var(--ink)"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        </svg>
      ))}
    </div>
  );
}
const OPS = [
  ['− 3x', '− 3x'],
  ['+ 4', '+ 4'],
  ['÷ 4', '÷ 4'],
];
const NAMES = ['Take 3x from both sides', 'Add 4 to both sides', 'Divide both sides by 4'];
const PRAISE = [
  'All the x’s on one side now.',
  'Loose numbers off the left. Nearly there.',
  'And there’s x on its own: x = 6. You never touched a cube.',
];
const GUIDE = [
  'Ooh, bold. Other orders can work too. For this route, take 3x from both sides first.',
  'For this route, cancel the −4 by adding 4 to both sides.',
  'Last one: divide both sides by 4.',
];

function Written({ next }: { next: () => void }) {
  const [working, setWorking] = useState([balance.WRITTEN_START]);
  const line = working.length - 1;
  const [moving, setMoving] = useState(false);
  const [message, say] = useState(
    'No scale this time. Picture it, and keep it level. Each move happens to both sides at once.',
  );
  async function move(i: number) {
    if (moving) return;
    const operation = balance.WRITTEN_MOVES[i];
    const result = operation && balance.writtenMove(working[line]!, operation);
    if (!result) {
      say(GUIDE[line]!);
      return;
    }
    setMoving(true);
    await sleep(520);
    setWorking([...working, result]);
    setMoving(false);
    say(PRAISE[line]!);
  }
  return (
    <>
      <div className="card">
        <p>
          Puzzle {balance.BALANCE_SOURCES.length} of {balance.BALANCE_SOURCES.length}
        </p>
        <h2 tabIndex={-1}>x on both sides</h2>
        <div className="lines" aria-label="Your working" aria-live="polite" role="list">
          {working.map(({ L, R }, i) => (
            <Fragment key={i}>
              <div className={'line ' + (i === line && i ? 'new' : '')} role="listitem">
                <span className="l">{balance.writtenSide(L)}</span>
                <span>=</span>
                <span className="r">{balance.writtenSide(R)}</span>
                <svg className="mini" viewBox="0 0 34 22" aria-hidden="true">
                  <path
                    d="M17 8 v12 M11 21 h12"
                    stroke="var(--ink)"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <g className="bm">
                    <path
                      d="M3 8 h28"
                      stroke="var(--ink)"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    <path
                      d="M3 8 l-3 6 h6 z M31 8 l-3 6 h6 z"
                      fill="var(--hi)"
                      stroke="var(--ink)"
                      strokeWidth="1.4"
                      strokeLinejoin="round"
                    />
                  </g>
                </svg>
              </div>
              {(i < line || moving) && (
                <div role="listitem" className="ops in">
                  <span>{OPS[i]![0]}</span>
                  <span className="ghost">=</span>
                  <span>{OPS[i]![1]}</span>
                </div>
              )}
            </Fragment>
          ))}
        </div>
        <p className="say" role="status">
          {message}
        </p>
      </div>
      <div className="moves">
        {line === balance.WRITTEN_MOVES.length ? (
          <button className="primary" onClick={next}>
            Hang on. Is it really 6?
          </button>
        ) : (
          NAMES.map((name, i) => (
            <button key={i} disabled={i < line || moving} onClick={() => move(i)}>
              {i < line ? 'Done: ' : ''}
              {name}
            </button>
          ))
        )}
      </div>
    </>
  );
}
