/**
 * L18: the "all rights reserved" notice (owner request 2026-12-08). The rights holder is the
 * trading name the owner confirmed in the lead session, "JoelBondoux.net", and nothing more
 * (docs/LEGAL.md "No personal details"), so these tests also guard that wording.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(__dirname, '../../../../..');
const read = (path: string) => readFileSync(resolve(root, path), 'utf8');

describe('rights notice', () => {
  const licence = read('LICENSE');

  it('reserves all rights for the rights holder, named by the trading name only', () => {
    expect(licence).toContain('© 2026 JoelBondoux.net. All rights reserved.');
    expect(licence).toContain('RevisionDen is made and owned by JoelBondoux.net.');
  });

  it('forbids copying and machine-learning use, and reserves text and data mining', () => {
    expect(licence).toMatch(/may be\s+viewed but not copied, modified, redistributed or sold/);
    expect(licence).toMatch(
      /train, test or\s+evaluate machine-learning or artificial intelligence/,
    );
    expect(licence).toMatch(/text and data mining/i);
  });

  it('keeps the Open Government Licence, open-source and exam board carve-outs', () => {
    expect(licence).toContain('Open Government Licence v3.0');
    expect(licence).toMatch(/open-source packages .* keep their own licences/s);
    expect(licence).toMatch(/Exam board specifications are not reproduced/);
  });

  it('gives the published help address as the contact', () => {
    expect(licence).toContain('help@revisionden.com');
  });

  it('marks every package as private and unlicensed', () => {
    const manifests = [
      'package.json',
      'apps/api/package.json',
      'apps/web/package.json',
      'apps/www/package.json',
      'packages/core/package.json',
      'packages/db/package.json',
      'e2e/package.json',
    ];
    for (const path of manifests) {
      const pkg = JSON.parse(read(path)) as { private?: boolean; license?: string };
      expect({ path, private: pkg.private, license: pkg.license }).toEqual({
        path,
        private: true,
        license: 'UNLICENSED',
      });
    }
  });

  it('adds the matching intellectual property clause to the terms of use', () => {
    const terms = read('docs/legal/terms-of-use.md');
    expect(terms).toContain('Version: 1.1');
    expect(terms).toMatch(/RevisionDen is made and owned by\s+\{\{OPERATOR_NAME\}\}/);
    expect(terms).toMatch(/text and data mining/i);
    expect(terms).toMatch(/- 1\.1: /);
  });
});
