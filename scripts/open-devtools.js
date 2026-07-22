/**
 * scripts/open-devtools.js
 * Mở React Native DevTools với URL đúng (fix Windows path issue với rn_fusebox.html)
 *
 * Dùng: node scripts/open-devtools.js
 *    hoặc: npm run devtools
 */
const http = require('http');
const { exec } = require('child_process');

const METRO_HOST = '127.0.0.1';  // dùng IPv4 trực tiếp, tránh Windows localhost IPv6 delay
const METRO_PORT = 8081;

http.get(`http://${METRO_HOST}:${METRO_PORT}/json`, (res) => {
  let data = '';
  res.on('data', (chunk) => { data += chunk; });
  res.on('end', () => {
    try {
      const devices = JSON.parse(data);
      if (!devices || devices.length === 0) {
        console.error('❌ Không có device nào kết nối với Metro.');
        console.error('   Hãy chắc chắn app đang chạy trên device/emulator.');
        process.exit(1);
      }

      const device = devices[0];
      // Thay rn_fusebox.html → index.html để tránh bug Windows path
      const wsPath = device.webSocketDebuggerUrl.replace(`ws://${METRO_HOST}:${METRO_PORT}`, '');
      const devtoolsUrl = `http://${METRO_HOST}:${METRO_PORT}/debugger-frontend/index.html`
        + `?ws=${encodeURIComponent(wsPath)}&sources.hide_add_folder=true`;

      console.log(`✅ Device: ${device.title}`);
      console.log(`🔗 DevTools URL:\n   ${devtoolsUrl}\n`);

      // Mở Chrome (Windows)
      const cmd = `start chrome "${devtoolsUrl}"`;
      exec(cmd, (err) => {
        if (err) {
          console.log('💡 Không mở được Chrome tự động. Copy URL trên và mở thủ công.');
        }
      });
    } catch (e) {
      console.error('❌ Lỗi parse JSON từ Metro:', e.message);
    }
  });
}).on('error', () => {
  console.error(`❌ Không kết nối được Metro tại http://${METRO_HOST}:${METRO_PORT}`);
  console.error('   Chạy "npx react-native start" trước.');
  process.exit(1);
});
