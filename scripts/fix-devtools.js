/**
 * scripts/fix-devtools.js
 * Postinstall script: fix React Native DevTools trên Windows
 *
 * Fix 1: Copy rn_fusebox.html → index.html (fix ENOENT trên Windows)
 * Fix 2: Patch Content-Security-Policy (fix màn hình trắng)
 */
const fs = require('fs');
const path = require('path');

const FRONTEND_DIR = path.join(
  __dirname,
  '..',
  'node_modules/@react-native/debugger-frontend/dist/third-party/front_end',
);

const src  = path.join(FRONTEND_DIR, 'rn_fusebox.html');
const dest = path.join(FRONTEND_DIR, 'index.html');

// Fix 1: Copy rn_fusebox.html → index.html
if (fs.existsSync(src) && !fs.existsSync(dest)) {
  fs.copyFileSync(src, dest);
  console.log('✅ [fix-devtools] Copied rn_fusebox.html → index.html');
}

// Fix 2: Patch CSP trong index.html
if (fs.existsSync(dest)) {
  let html = fs.readFileSync(dest, 'utf8');

  const OLD_CSP = "object-src 'none'; script-src 'self' 'unsafe-eval' https://chrome-devtools-frontend.appspot.com; worker-src 'self' blob:";
  const NEW_CSP = "object-src 'none'; script-src 'self' 'unsafe-eval' 'unsafe-inline' https://chrome-devtools-frontend.appspot.com http://localhost:8081; worker-src 'self' blob:";

  if (html.includes(OLD_CSP)) {
    html = html.replace(OLD_CSP, NEW_CSP);
    fs.writeFileSync(dest, html, 'utf8');
    console.log('✅ [fix-devtools] Patched Content-Security-Policy in index.html');
  } else if (html.includes(NEW_CSP)) {
    console.log('ℹ️  [fix-devtools] CSP already patched, skipping.');
  } else {
    console.warn('⚠️  [fix-devtools] CSP pattern not found — may need manual fix.');
  }
}
