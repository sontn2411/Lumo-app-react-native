const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');
const { withNativeWind } = require('nativewind/metro');
const os = require('os');

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const config = {
  resolver: {
    // Loại bỏ file không cần trong node_modules → giảm số modules transform
    // Chỉ block __tests__, __mocks__ và file .test/.spec — KHÔNG block thư mục specs/
    // vì react-native core dùng thư mục specs/ cho NativeModule specs
    blockList: [
      /node_modules[\\/].*[\\/]__tests__[\\/].*/,
      /node_modules[\\/].*[\\/]__mocks__[\\/].*/,
      /node_modules[\\/].*[\\/]__fixtures__[\\/].*/,
      /node_modules[\\/].*\.(test|spec)\.(js|ts|tsx|jsx)$/,
    ],
  },

  transformer: {
    // inlineRequires: lazy-load modules chỉ khi cần
    // → giảm thời gian khởi động app đáng kể
    getTransformOptions: async () => ({
      transform: {
        inlineRequires: true,
      },
    }),
  },

  // Tận dụng tối đa CPU cores để transform song song
  maxWorkers: Math.max(1, os.cpus().length - 1),
};

module.exports = withNativeWind(mergeConfig(getDefaultConfig(__dirname), config), {
  input: './global.css',
});
