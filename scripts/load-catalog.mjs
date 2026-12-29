// Shared loader for data/logos.yml + data/categories.yml.
// Used by validate.mjs and build.mjs so they agree on the same source of truth.

import fs from 'node:fs';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import yaml from 'js-yaml';
import { svgRoot, logoDimensions } from './svg-size.mjs';
import { slugify } from './slugify.mjs';

export function loadCatalog(repoRoot) {
  const logosPath = path.join(repoRoot, 'data', 'logos.yml');
  const categoriesPath = path.join(repoRoot, 'data', 'categories.yml');
  const iconsDir = path.join(repoRoot, 'icons');

  const logos = yaml.load(fs.readFileSync(logosPath, 'utf8'));
  const categories = yaml.load(fs.readFileSync(categoriesPath, 'utf8'));
  const retiredSlugs = yaml.load(fs.readFileSync(path.join(repoRoot, 'data', 'retired-slugs.yml'), 'utf8'));

  if (!Array.isArray(logos)) {
    throw new Error(`data/logos.yml must be a YAML list, got ${typeof logos}`);
  }
  if (!categories || typeof categories !== 'object') {
    throw new Error(`data/categories.yml must be a YAML map`);
  }

  if (!Array.isArray(retiredSlugs)) {
    throw new Error('data/retired-slugs.yml must be a YAML list');
  }
  return { logos, categories, iconsDir, logosPath, categoriesPath, retiredSlugs };
}

export function hasSvgNamespace(svg) {
  const root = svgRoot(svg);
  return Boolean(root && /\sxmlns\s*=\s*(["'])http:\/\/www\.w3\.org\/2000\/svg\1/.test(root));
}

function isHttpsUrl(value) {
  if (typeof value !== 'string' || !/^https:\/\/[^\s]+$/i.test(value)) return false;
  try {
    return Boolean(new URL(value).hostname);
  } catch {
    return false;
  }
}

function validateBrandInfo(logos, seenSlugs, previous, errors) {
  const successors = new Map();
  const labels = new Map();
  const events = {
    replaced: 'logo_refresh',
    current: 'name_change',
    merged: 'merger',
    discontinued: 'closure',
  };
  for (const logo of logos) {
    if (!seenSlugs.has(logo?.slug)) continue;
    const { slug, brandInfo: info } = logo;
    const label = `data/logos.yml: ${logo.name} (${slug}) brandInfo`;
    labels.set(slug, label);
    const changed = previous && (!isDeepStrictEqual(previous.logos.get(slug), logo)
      || previous.changedIcons.has(`icons/${slug}.svg`));
    if (info === undefined && !changed) continue;
    if (!info || typeof info !== 'object' || Array.isArray(info) || info instanceof Date) {
      errors.push(`${label}: add an object with status and source`);
      continue;
    }
    const validStatus = typeof info.status === 'string' && Object.hasOwn(events, info.status);
    if (!validStatus) {
      errors.push(`${label}.status: use current, replaced, merged or discontinued`);
    }
    if (!isHttpsUrl(info.source)) {
      errors.push(`${label}.source: provide an official HTTPS URL`);
    }
    if (validStatus && info.event !== undefined && info.event !== events[info.status]) {
      errors.push(`${label}.event: use ${events[info.status]} for status ${info.status}`);
    }
    for (const field of ['brandId', 'previousName', 'previousSlug', 'firstRelease']) {
      if (info[field] !== undefined && (typeof info[field] !== 'string' || !info[field].trim())) {
        errors.push(`${label}.${field}: use a non-empty string or omit it`);
      }
    }
    for (const field of ['changedOn', 'verifiedOn']) {
      const date = info[field];
      if (date === undefined) continue;
      if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)
          || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) {
        errors.push(`${label}.${field}: use a real calendar date quoted as "YYYY-MM-DD" or omit it`);
      }
    }
    for (const field of ['predecessor', 'successor']) {
      const target = info[field];
      if (target === undefined) continue;
      if (!seenSlugs.has(target) || (field === 'predecessor' && target === slug)) {
        errors.push(`${label}.${field}: replace ${JSON.stringify(target)} with another canonical logo slug`);
      } else if (field === 'successor') {
        successors.set(slug, target);
      }
    }
    if (['merged', 'replaced'].includes(info.status) && info.successor === undefined) {
      errors.push(`${label}.successor: add the replacement logo's canonical slug`);
    }
    if (['current', 'discontinued'].includes(info.status) && info.successor !== undefined) {
      errors.push(`${label}.successor: remove it for status ${info.status}`);
    }
  }

  // Each logo has at most one outgoing edge. Visit each chain only once.
  const visited = new Set();
  for (const start of successors.keys()) {
    const chain = new Set();
    let slug = start;
    while (successors.has(slug) && !visited.has(slug)) {
      visited.add(slug);
      chain.add(slug);
      slug = successors.get(slug);
    }
    if (chain.has(slug)) {
      const path = [...chain];
      const cycle = path.slice(path.indexOf(slug));
      errors.push(`${labels.get(slug)}.successor: break the cycle ${[...cycle, slug].join(' -> ')}`);
    }
  }
}

export function validateCatalog({ logos, categories, iconsDir, retiredSlugs }, previous) {
  const errors = [];

  const slugRe = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
  const seenSlugs = new Set();

  for (const [i, logo] of logos.entries()) {
    const where = `data/logos.yml[${i}] (slug=${logo?.slug ?? '?'})`;

    if (!logo || typeof logo !== 'object') {
      errors.push(`${where}: not an object`);
      continue;
    }
    if (typeof logo.slug !== 'string' || !logo.slug) {
      errors.push(`${where}: missing or empty 'slug'`);
      continue;
    }
    if (!slugRe.test(logo.slug)) {
      errors.push(`${where}: slug "${logo.slug}" doesn't match kebab-case rule [a-z0-9]+(-[a-z0-9]+)*`);
    }
    if (logo.slug !== slugify(logo.slug)) {
      errors.push(`${where}: slug "${logo.slug}" isn't canonical (slugify() rewrites it to "${slugify(logo.slug)}")`);
    }
    if (seenSlugs.has(logo.slug)) {
      errors.push(`${where}: duplicate slug "${logo.slug}"`);
      continue;
    }
    seenSlugs.add(logo.slug);

    if (typeof logo.name !== 'string' || !logo.name.trim()) {
      errors.push(`${where}: missing or empty 'name' (human display)`);
    }
    if (typeof logo.category !== 'string' || !logo.category) {
      errors.push(`${where}: missing 'category'`);
    } else if (!Object.prototype.hasOwnProperty.call(categories, logo.category)) {
      errors.push(`${where}: category "${logo.category}" not in data/categories.yml`);
    }

    const iconPath = path.join(iconsDir, `${logo.slug}.svg`);
    if (!fs.existsSync(iconPath)) {
      errors.push(`${where}: icons/${logo.slug}.svg does not exist`);
    } else {
      const svg = fs.readFileSync(iconPath, 'utf8');
      if (!hasSvgNamespace(svg)) {
        errors.push(`${where}: icons/${logo.slug}.svg requires xmlns="http://www.w3.org/2000/svg" on the root <svg>`);
      }
      try {
        const root = svgRoot(svg);
        const expected = logoDimensions(svg, logo.slug);
        for (const name of ['width', 'height']) {
          const attribute = new RegExp(`\\s${name}\\s*=\\s*(["'])(.*?)\\1`);
          const size = expected[name];
          if (Number(root.match(attribute)?.[2]) !== size) {
            errors.push(`${where}: root ${name} must be ${size} for this viewBox`);
          }
        }
      } catch (error) {
        errors.push(`${where}: ${error.message}`);
      }
    }

    if (logo.aliases !== undefined && !Array.isArray(logo.aliases)) {
      errors.push(`${where}: 'aliases' must be an array of strings`);
    }
    if (logo.tags !== undefined && !Array.isArray(logo.tags)) {
      errors.push(`${where}: 'tags' must be an array of strings`);
    }
  }

  validateBrandInfo(logos, seenSlugs, previous, errors);

  // Aliases are alternate lookup keys (e.g. retired slugs), so they share the
  // slug namespace: an alias must not collide with any slug or another alias.
  const seenAliases = new Map();
  for (const [i, logo] of logos.entries()) {
    for (const alias of (Array.isArray(logo?.aliases) ? logo.aliases : [])) {
      const where = `data/logos.yml[${i}] (slug=${logo.slug})`;
      if (typeof alias !== 'string' || !slugRe.test(alias)) {
        errors.push(`${where}: alias "${alias}" isn't a kebab-case slug`);
        continue;
      }
      if (seenSlugs.has(alias)) {
        errors.push(`${where}: alias "${alias}" collides with an existing slug`);
      }
      if (seenAliases.has(alias)) {
        errors.push(`${where}: alias "${alias}" already used by slug "${seenAliases.get(alias)}"`);
      }
      seenAliases.set(alias, logo.slug);
    }
  }

  const seenRetired = new Set();
  for (const slug of retiredSlugs) {
    if (!seenAliases.has(slug)) {
      errors.push(`data/retired-slugs.yml: "${slug}" must be an alias of a current logo`);
    }
    if (seenRetired.has(slug)) {
      errors.push(`data/retired-slugs.yml: duplicate slug "${slug}"`);
    }
    seenRetired.add(slug);
  }

  // Orphan check: every icons/*.svg must have a matching data/logos.yml entry.
  if (fs.existsSync(iconsDir)) {
    const onDisk = fs.readdirSync(iconsDir).filter((f) => f.endsWith('.svg'));
    for (const file of onDisk) {
      const slug = file.replace(/\.svg$/, '');
      if (!seenSlugs.has(slug)) {
        errors.push(`icons/${file}: orphan — no entry in data/logos.yml`);
      }
    }
  }

  // Category sanity.
  for (const [slug, meta] of Object.entries(categories)) {
    if (slug !== slugify(slug)) {
      errors.push(`data/categories.yml: key "${slug}" isn't a canonical slug`);
    }
    if (!meta || typeof meta.displayName !== 'string' || !meta.displayName.trim()) {
      errors.push(`data/categories.yml[${slug}]: missing 'displayName'`);
    }
  }

  return errors;
}
