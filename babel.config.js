module.exports = {
  presets: [
    'module:@react-native/babel-preset',
    'nativewind/babel', // NativeWind v4: phải dùng là preset, không phải plugin
  ],
  plugins: [
    'react-native-reanimated/plugin', // must be last
  ],
};
