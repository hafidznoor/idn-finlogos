// Generates the Android library sources from dist/manifest.json + dist/icons/.
// Must run AFTER scripts/build.mjs has produced dist/.
//
//   platforms/android/library/src/main/assets/idn-finlogos/<slug>.svg   (copied)
//   platforms/android/library/src/main/kotlin/.../Catalog.kt            (generated)
//   platforms/android/gradle.properties                                 (VERSION updated)

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { copyPlatformAssets } from './platform-assets.mjs';
import { loadCatalog } from './load-catalog.mjs';

const REPO = path.resolve(import.meta.dirname, '..');
const DIST = path.join(REPO, 'dist');
const MANIFEST_PATH = path.join(DIST, 'manifest.json');
const ANDROID_ROOT = path.join(REPO, 'platforms', 'android');
const LIB_ROOT = path.join(ANDROID_ROOT, 'library');
const ASSETS_DIR = path.join(LIB_ROOT, 'src', 'main', 'assets', 'idn-finlogos');
const KOTLIN_DIR = path.join(LIB_ROOT, 'src', 'main', 'kotlin', 'com', 'hafidznoor', 'idnfinlogos');
const GRADLE_PROPS = path.join(ANDROID_ROOT, 'gradle.properties');

function updateJitPackExamples(version) {
  // The original 2.6.0 tag predates the signing fix. Only this version needs a commit.
  const coordinate = version === '2.6.0' ? '845825f' : version;
  for (const root of [REPO, ANDROID_ROOT]) {
    const file = path.join(root, 'README.md');
    const readme = fs.readFileSync(file, 'utf8');
    const updated = readme.replace(
      /com\.github\.hafidznoor:idn-finlogos:[^"]+/g,
      `com.github.hafidznoor:idn-finlogos:${coordinate}`
    );
    if (updated !== readme) fs.writeFileSync(file, updated);
  }
}

// Kotlin/Java string escape. Strings in source: backslash, double-quote, dollar (template), control chars.
function kt(s) {
  return '"' + String(s)
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\$/g, '\\$')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\t/g, '\\t') + '"';
}

function ktList(items) {
  if (items.length === 0) return 'emptyList()';
  return 'listOf(' + items.map(kt).join(', ') + ')';
}

function brandInfoEntries(manifest) {
  // Older web builds omit brandInfo. Use the source catalogue for those builds.
  const fallback = manifest.logos.some(logo => logo.brandInfo)
    ? null
    : new Map(loadCatalog(REPO).logos.map(logo => [logo.slug, logo.brandInfo]));
  const fields = [
    'brandId', 'status', 'event', 'changedOn', 'predecessor', 'successor',
    'source', 'verifiedOn', 'firstRelease', 'previousName', 'previousSlug'
  ];
  const entries = [];
  for (const { slug, brandInfo: metadata } of manifest.logos) {
    const brandInfo = metadata ?? fallback?.get(slug);
    if (!brandInfo) continue;
    const args = fields.filter(field => brandInfo[field] != null)
      .map(field => `${field}=${kt(brandInfo[field])}`);
    entries.push(`        ${kt(slug)} to BrandInfo(${args.join(', ')}),`);
  }
  return entries;
}

function main() {
  if (!fs.existsSync(MANIFEST_PATH)) {
    console.error(`Missing ${MANIFEST_PATH}. Run \`npm run build\` first.`);
    process.exit(1);
  }
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));

  fs.mkdirSync(KOTLIN_DIR, { recursive: true });

  copyPlatformAssets(manifest, DIST, ASSETS_DIR);

  // Generate Catalog.kt — the data, immutable.
  const categoriesSorted = Object.entries(manifest.categories)
    .map(([slug, meta]) => ({ slug, displayName: meta.displayName, count: meta.count }))
    .sort((a, b) => a.slug.localeCompare(b.slug));

  const lines = [];
  lines.push('// Generated file — do not edit by hand.');
  lines.push('// Source: data/logos.yml. Regenerate via `npm run build:android`.');
  lines.push('//');
  lines.push('// Logo SVGs are licensed CC-BY-NC-4.0 (see LICENSE-ASSETS at repo root).');
  lines.push('// This Kotlin code is licensed MIT (see LICENSE at repo root).');
  lines.push('');
  lines.push('package com.hafidznoor.idnfinlogos');
  lines.push('');
  lines.push('internal object Catalog {');
  lines.push(`    const val VERSION: String = ${kt(manifest.version)}`);
  lines.push('');
  lines.push('    val LOGOS: List<LogoMeta> = listOf(');
  for (const logo of manifest.logos) {
    const aliases = ktList(logo.aliases ?? []);
    const tags = ktList(logo.tags ?? []);
    lines.push(
      `        LogoMeta(slug=${kt(logo.slug)}, name=${kt(logo.name)}, ` +
      `category=${kt(logo.category)}, aliases=${aliases}, tags=${tags}, ` +
      `assetPath=${kt(`idn-finlogos/${logo.slug}.svg`)}),`
    );
  }
  lines.push('    )');
  lines.push('');
  const history = brandInfoEntries(manifest);
  if (history.length) {
    lines.push('    val BRAND_INFO: Map<String, BrandInfo> = mapOf(');
    lines.push(...history);
    lines.push('    )');
  } else {
    lines.push('    val BRAND_INFO: Map<String, BrandInfo> = emptyMap()');
  }
  lines.push('');
  lines.push('    val CATEGORIES: List<Category> = listOf(');
  for (const c of categoriesSorted) {
    lines.push(`        Category(slug=${kt(c.slug)}, displayName=${kt(c.displayName)}, count=${c.count}),`);
  }
  lines.push('    )');
  lines.push('}');
  lines.push('');

  fs.writeFileSync(path.join(KOTLIN_DIR, 'Catalog.kt'), lines.join('\n'));

  // Update gradle.properties VERSION_NAME to match npm version.
  let gradleProps = fs.existsSync(GRADLE_PROPS)
    ? fs.readFileSync(GRADLE_PROPS, 'utf8')
    : '';

  const versionLine = `VERSION_NAME=${manifest.version}`;
  if (/^VERSION_NAME=.*/m.test(gradleProps)) {
    gradleProps = gradleProps.replace(/^VERSION_NAME=.*$/m, versionLine);
  } else {
    gradleProps = (gradleProps.trim() + '\n' + versionLine + '\n').replace(/^\n+/, '');
  }
  fs.writeFileSync(GRADLE_PROPS, gradleProps);
  updateJitPackExamples(manifest.version);

  console.log(`Built Android library`);
  console.log(`  logos copied:    ${manifest.logos.length}`);
  console.log(`  Catalog.kt:      ${path.relative(REPO, path.join(KOTLIN_DIR, 'Catalog.kt'))}`);
  console.log(`  assets:          ${path.relative(REPO, ASSETS_DIR)}`);
  console.log(`  version:         ${manifest.version}`);
}

main();
