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
    // Keep xmlns for <img> and CSS backgrounds. SVGO 3 ignores active: false.
    'removeDimensions',
    'removeXMLProcInst',
    'removeComments',
    'removeMetadata',
    'removeEditorsNSData',
    'sortAttrs',
    'sortDefsChildren'
  ]
};
