// Run after build:all. Pass the base revision to detect removals even when
// both the catalog and the list of retired slugs change in the same PR.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import yaml from 'js-yaml';
import { getLogo, getLogoUrl, listLogos } from 'idn-finlogos';
import { getLogoSvg } from 'idn-finlogos/vanilla';
import { BASE_SIZE, sizeLogo, svgRoot } from './svg-size.mjs';

const require = createRequire(import.meta.url);
// Brand name lookup must not switch to the app icon when capitalization changes.
for (const [input, expected] of [
  ['jago', 'jago'],
  ['Jago', 'jago'],
  ['JAGO', 'jago'],
  ['Jago App', 'jago-app'],
  ['jago-app', 'jago-app']
]) {
  assert.equal((await getLogo(input))?.slug, expected, `Unexpected logo for "${input}"`);
  assert.equal(require('idn-finlogos').getLogo(input)?.slug, expected, `Unexpected CommonJS logo for "${input}"`);
}

const base = process.argv[2];
const read = file => fs.readFileSync(file);
const manifest = JSON.parse(read('dist/manifest.json'));
const retired = new Set(yaml.load(read('data/retired-slugs.yml')));
const canonical = new Set(manifest.logos.map(logo => logo.slug));
const aliases = new Map(manifest.logos.flatMap(logo =>
  logo.aliases.map(alias => [alias, logo.slug])
));

if (base) {
  const previous = file => yaml.load(execFileSync('git', ['show', `${base}:${file}`], { encoding: 'utf8' }));
  for (const logo of previous('data/logos.yml')) {
    assert(canonical.has(logo.slug) || retired.has(logo.slug),
      `Lost public paths for ${logo.slug}. Add it to aliases and data/retired-slugs.yml.`);
    for (const alias of logo.aliases ?? []) {
      assert(aliases.has(alias) || canonical.has(alias), `Removed lookup key: ${alias}`);
    }
  }
  const files = execFileSync('git', ['ls-tree', '--name-only', base, 'data/'], { encoding: 'utf8' });
  if (files.split('\n').includes('data/retired-slugs.yml')) {
    for (const slug of previous('data/retired-slugs.yml')) {
      assert(retired.has(slug), `Removed permanent alias: ${slug}`);
    }
  }
}

const [pack] = JSON.parse(execFileSync('npm', ['pack', '--dry-run', '--json'], {
  encoding: 'utf8', maxBuffer: 16 * 1024 * 1024
}));
const packaged = new Set(pack.files.map(file => file.path));
const flutter = yaml.load(read('platforms/flutter/pubspec.yaml'));
const flutterAssets = new Set(flutter.flutter.assets);
const platforms = [
  'Sources/IdnFinLogos/Icons',
  'platforms/android/library/src/main/assets/idn-finlogos',
  'platforms/flutter/assets/idn-finlogos'
];
const files = (dir, extension) => new Set(fs.readdirSync(dir).filter(name => name.endsWith(extension)));
const publicSlugs = [...canonical, ...retired];
const mobileFiles = new Set(publicSlugs.map(slug => `${slug}.svg`));
const pngFiles = new Set();

assert.deepEqual(new Set(manifest.retiredSlugs), retired);
assert.equal(listLogos().length, canonical.size, 'Aliases must not add catalog entries');
for (const slug of publicSlugs) {
  const svg = `dist/icons/${slug}.svg`;
  assert(flutterAssets.has(`assets/idn-finlogos/${slug}.svg`), `Missing Flutter registration: ${slug}`);
  for (const dir of platforms) {
    assert.deepEqual(read(`${dir}/${slug}.svg`), read(svg), `Incorrect SVG: ${dir}/${slug}.svg`);
  }
  for (const scale of [1, 2, 3, 4]) {
    const name = `${slug}@${scale}x.png`;
    pngFiles.add(name);
    assert(packaged.has(`dist/png/${name}`), `Missing PNG in npm package: ${name}`);
    // The PNG IHDR stores the canvas width and height as big-endian integers.
    const png = read(`dist/png/${name}`);
    assert.equal(png.readUInt32BE(16), BASE_SIZE * scale, `Incorrect width: ${name}`);
    assert.equal(png.readUInt32BE(20), BASE_SIZE * scale, `Incorrect height: ${name}`);
  }
}
for (const dir of platforms) assert.deepEqual(files(dir, '.svg'), mobileFiles, dir);
assert.deepEqual(files('dist/png', '.png'), pngFiles, 'PNG paths must match published slugs');

for (const slug of [...canonical, ...aliases.keys()]) {
  const svg = read(`dist/icons/${slug}.svg`).toString();
  assert.equal(svgRoot(svg), svgRoot(sizeLogo(svg, slug)), `Incorrect SVG size: ${slug}`);
  for (const ext of ['svg', 'mjs', 'js', 'd.ts']) {
    const file = `dist/icons/${slug}.${ext}`;
    assert(packaged.has(file), `Missing npm file: ${file}`);
  }
}
for (const slug of retired) {
  const target = aliases.get(slug);
  assert(target, `Missing alias: ${slug}`);
  const logo = await getLogo(slug);
  assert.equal(logo?.slug, target, `Wrong target for ${slug}`);
  assert.equal(getLogoUrl(slug), getLogoUrl(target));
  assert.equal(getLogoSvg(slug), logo.svg);
  assert.equal((await import(`idn-finlogos/icons/${slug}`)).default, logo.svg);
  assert.equal(require(`idn-finlogos/icons/${slug}`), logo.svg);
  assert.equal(read(require.resolve(`idn-finlogos/icons/${slug}.svg`)).toString(), logo.svg);
  for (const scale of [1, 2, 3, 4]) {
    const png = key => read(require.resolve(`idn-finlogos/png/${key}@${scale}x.png`));
    assert.deepEqual(png(slug), png(target), `Wrong PNG for ${slug}@${scale}x`);
  }
}
console.log(`Verified ${canonical.size} canonical logos, ${retired.size} retired slugs and ${pack.entryCount} npm files.`);
