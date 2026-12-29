export default {
  multipass: true,
  floatPrecision: 3,
  plugins: [
    {
      name: 'preset-default',
      params: {
        overrides: {
          removeViewBox: false,
          cleanupIds: false,
          inlineStyles: { onlyMatchedOnce: false },
          convertPathData: { floatPrecision: 3 },
          convertTransform: { floatPrecision: 3 }
        }
      }
    },
    // Keep xmlns on the root <svg>: without it, <img> and CSS background-image
    // render nothing. (SVGO 3 ignores the v1 `active` flag, so removeXMLNS must
    // simply not be listed.)
    // Dimensions are still stripped, as before; listed as a plain name so the
    // config states what actually runs.
    'removeDimensions',
    'removeXMLProcInst',
    'removeComments',
    'removeMetadata',
    'removeEditorsNSData',
    'sortAttrs',
    'sortDefsChildren'
  ]
};
