import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { validateCatalog } from '../scripts/load-catalog.mjs';

function fixture(t) {
  const iconsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'brand-info-'));
  t.after(() => fs.rmSync(iconsDir, { recursive: true, force: true }));
  const logos = ['alpha', 'beta', 'gamma'].map(slug => {
    fs.writeFileSync(path.join(iconsDir, slug + '.svg'),
      '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"/>');
    return { slug, name: slug.toUpperCase(), category: 'bank' };
  });
  const categories = { bank: { displayName: 'Bank' } };
  const previous = {
    logos: new Map(logos.map(logo => [logo.slug, structuredClone(logo)])),
    changedIcons: new Set(),
  };
  const check = () => validateCatalog({ logos, iconsDir, categories, retiredSlugs: [] }, previous);
  return { logos, previous, check };
}

const current = { status: 'current', source: 'https://bank.example/brand' };

test('only new, edited or redrawn logos require brandInfo', t => {
  const { logos, previous, check } = fixture(t);
  assert.deepEqual(check(), []);
  previous.logos.delete('alpha');
  logos[1].aliases = ['old-beta'];
  previous.changedIcons.add('icons/gamma.svg');
  const errors = check();
  for (const name of ['ALPHA', 'BETA', 'GAMMA']) {
    assert.match(errors.join('\n'), new RegExp(name + '.*status and source'));
  }
  logos[0].brandInfo = { status: 'current' };
  logos[1].brandInfo = { source: current.source };
  logos[2].brandInfo = current;
  assert.match(check().join('\n'), /ALPHA.*brandInfo.source/);
  assert.match(check().join('\n'), /BETA.*brandInfo.status/);
  for (const logo of logos) logo.brandInfo = current;
  assert.deepEqual(check(), []);
});

test('validate calendar dates and canonical references', t => {
  const { logos, check } = fixture(t);
  logos[0].brandInfo = { ...current, changedOn: '2025-02-29', verifiedOn: '2024-02-29', predecessor: 'missing' };
  logos[1].brandInfo = { ...current, status: 'merged', successor: 'alias' };
  logos[2].aliases = ['alias'];
  const errors = check().join('\n');
  assert.match(errors, /ALPHA.*changedOn.*calendar date/);
  assert.match(errors, /ALPHA.*predecessor.*canonical/);
  assert.match(errors, /BETA.*successor.*canonical/);
  assert.doesNotMatch(errors, /verifiedOn/);
});

test('reject replacement cycles and allow a chain ending in a closure', t => {
  const { logos, check } = fixture(t);
  logos[0].brandInfo = { ...current, status: 'replaced', successor: 'beta' };
  logos[1].brandInfo = { ...current, status: 'merged', successor: 'alpha' };
  assert.match(check().join('\n'), /ALPHA.*cycle alpha -> beta -> alpha/);
  logos[1].brandInfo.successor = 'gamma';
  logos[2].brandInfo = { ...current, status: 'discontinued' };
  assert.deepEqual(check(), []);
  logos[0].brandInfo.successor = 'alpha';
  assert.match(check().join('\n'), /cycle alpha -> alpha/);
});
