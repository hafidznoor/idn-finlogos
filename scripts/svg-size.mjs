export const BASE_SIZE = 80;

export function svgRoot(svg) {
  return svg.match(/<svg\b(?:[^>"']|"[^"]*"|'[^']*')*>/)?.[0];
}

export function readViewBox(svg, slug) {
  const value = svgRoot(svg)?.match(/\sviewBox\s*=\s*(["'])(.*?)\1/s)?.[2];
  const values = value?.trim().split(/[\s,]+/).map(Number);
  if (values?.length !== 4 || !values.every(Number.isFinite) || values[2] <= 0 || values[3] <= 0) {
    throw new Error(`${slug}: invalid root viewBox`);
  }
  return values;
}

export function withoutDimensions(svg) {
  const root = svgRoot(svg);
  const attributes = root.replace(/\s(?:width|height)\s*=\s*(?:"[^"]*"|'[^']*')/g, '');
  return svg.replace(root, () => attributes);
}

export function logoDimensions(svg, slug) {
  const [, , width, height] = readViewBox(svg, slug);
  const scale = BASE_SIZE / Math.max(width, height);
  const pixels = value => Number((value * scale).toFixed(6));
  return { width: pixels(width), height: pixels(height) };
}

export function sizeLogo(svg, slug) {
  const { width, height } = logoDimensions(svg, slug);
  return withoutDimensions(svg).replace('<svg', `<svg width="${width}" height="${height}"`);
}
