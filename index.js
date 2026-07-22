/**
 * @format
 */

// Polyfill Intl locale cho Hermes engine (fix "No locale data registered")
// Có thể xóa sau khi rebuild với hermesFlags = ["-O", "-output-source-map", "-intl"]
if (typeof Intl !== 'undefined') {
  try {
    Intl.getCanonicalLocales('en-US');
  } catch {
    // Hermes thiếu locale data → dùng fallback
    const originalDateTimeFormat = Intl.DateTimeFormat;
    Intl.DateTimeFormat = function(locale, options) {
      try {
        return new originalDateTimeFormat(locale, options);
      } catch {
        return new originalDateTimeFormat('en', options);
      }
    };
    Intl.DateTimeFormat.supportedLocalesOf = originalDateTimeFormat.supportedLocalesOf;
  }
}

import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

AppRegistry.registerComponent(appName, () => App);
