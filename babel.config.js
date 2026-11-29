module.exports = function (api) {
  api.cache(true);

  // NativeWind's Babel transform injects css-interop imports into module scope,
  // which breaks jest.mock() factories. Tests don't assert styles, so keep the
  // standard JSX transform there.
  const isTest = process.env.NODE_ENV === 'test';

  return {
    presets: [
      ['babel-preset-expo', isTest ? {} : { jsxImportSource: 'nativewind' }],
      ...(isTest ? [] : ['nativewind/babel']),
    ],
  };
};
