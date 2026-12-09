import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const plistCandidates = [
  path.join(repoRoot, 'ios', 'App', 'App', 'GoogleService-Info.plist'),
  process.env.GOOGLE_SERVICE_INFO_PLIST || '',
  'C:\\Users\\ahmed_2znamve\\.elmuslim-signing\\apple\\GoogleService-Info.plist',
].filter(Boolean);

function parseSimplePlist(xml) {
  const out = {};
  const re = /<key>([^<]+)<\/key>\s*(?:<string>([^<]*)<\/string>|<(true|false)\s*(?:\/><\/|\/>|><\/\3>))/g;
  let m;
  while ((m = re.exec(xml)) !== null) {
    const key = m[1].trim();
    if (m[2] !== undefined) out[key] = m[2].trim();
    else if (m[3] !== undefined) out[key] = m[3] === 'true';
  }
  return out;
}

let plistData = {};
let usedPath = '';
for (const p of plistCandidates) {
  if (fs.existsSync(p)) {
    plistData = parseSimplePlist(fs.readFileSync(p, 'utf8'));
    usedPath = p;
    break;
  }
}

if (!plistData.API_KEY || !plistData.GOOGLE_APP_ID) {
  console.warn('[inject-firebase-config] Warning: GoogleService-Info.plist not found; skipping build-time HTML injection.');
  process.exit(0);
}

const configPayload = {
  projectId: plistData.PROJECT_ID || 'elmuslim-de038',
  authDomain: `${plistData.PROJECT_ID || 'elmuslim-de038'}.firebaseapp.com`,
  storageBucket: plistData.STORAGE_BUCKET || 'elmuslim-de038.firebasestorage.app',
  messagingSenderId: plistData.GCM_SENDER_ID || '',
  iosApiKey: plistData.API_KEY,
  iosAppId: plistData.GOOGLE_APP_ID,
  iosClientId: plistData.CLIENT_ID || '',
  reversedClientId: plistData.REVERSED_CLIENT_ID || '',
  bundleId: plistData.BUNDLE_ID || 'app.elmuslim',
};

const scriptTag = `<script id="elmuslim-native-fb-cfg">window.__ELMUSLIM_NATIVE_FIREBASE__=${JSON.stringify(configPayload)};</script>`;
const indexHtmlPath = path.join(repoRoot, 'www', 'index.html');
let html = fs.readFileSync(indexHtmlPath, 'utf8');
if (html.includes('id="elmuslim-native-fb-cfg"')) {
  html = html.replace(/<script id="elmuslim-native-fb-cfg">[\s\S]*?<\/script>/, scriptTag);
} else {
  html = html.replace('</head>', `  ${scriptTag}\n</head>`);
}
fs.writeFileSync(indexHtmlPath, html, 'utf8');
console.log(`[inject-firebase-config] Injected iOS Firebase config from ${path.basename(usedPath)} (${configPayload.iosAppId})`);
