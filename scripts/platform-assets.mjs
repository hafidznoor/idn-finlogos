import fs from 'node:fs';
import path from 'node:path';

// The SDK catalogs contain canonical records only. Keep direct file access
// working for former canonical names, using the SVG aliases emitted by build.mjs.
export function copyPlatformAssets(manifest, dist, target) {
  const slugs = [...manifest.logos.map(logo => logo.slug), ...manifest.retiredSlugs].sort();
  fs.rmSync(target, { recursive: true, force: true });
  fs.mkdirSync(target, { recursive: true });
  for (const slug of slugs) {
    const file = `${slug}.svg`;
    fs.copyFileSync(path.join(dist, 'icons', file), path.join(target, file));
  }
  return slugs;
}
