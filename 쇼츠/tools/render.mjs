// 4단계: 화면을 한 장씩 그려 mp4로 만든다.
// 사용:
//   node tools/render.mjs <에피소드 폴더> still 1,5,12   → build/still_1.png ... (그 초의 화면을 그림으로. 미리 보기용)
//   node tools/render.mjs <에피소드 폴더> video          → out/video.mp4
// 크롬을 화면 없이 띄워 engine/index.html 의 canvas 를 1초에 30장씩 찍고, ffmpeg 가 소리와 합친다.
// 크롬이 다른 곳에 깔려 있으면 CHROME_PATH 환경 변수로 위치를 알려 준다.
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
if (!process.argv[2]) { console.error('사용: node tools/render.mjs <에피소드 폴더> video | still <초,초,...>'); process.exit(1); }
const ep = path.resolve(process.argv[2]);
const mode = process.argv[3] || 'video';
const FPS = 30;
const build = path.join(ep, 'build'), outDir = path.join(ep, 'out');
if (!fs.existsSync(path.join(build, 'timeline.json'))) { console.error('build/timeline.json 이 없습니다. 먼저 tools/tts.py 를 실행하세요.'); process.exit(1); }
const tl = JSON.parse(fs.readFileSync(path.join(build, 'timeline.json'), 'utf8'));
const { width = 1080, height = 1920 } = tl.meta || {};

const chrome = [process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].find(p => p && fs.existsSync(p));
if (!chrome) { console.error('크롬을 찾지 못했습니다. 크롬을 설치하거나 CHROME_PATH 에 실행 파일 위치를 넣어 주세요.'); process.exit(1); }

const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--allow-file-access-from-files', '--force-color-profile=srgb'] });
const page = await browser.newPage();
await page.setViewport({ width, height });
page.on('pageerror', e => console.error('화면 오류:', e.message));
await page.goto(pathToFileURL(path.join(root, 'engine', 'index.html')).href, { waitUntil: 'networkidle0', timeout: 60000 }).catch(() => console.error('주의: 글꼴을 내려받지 못해 기본 글꼴로 그립니다.'));
const visuals = path.join(ep, 'visuals.js');
if (fs.existsSync(visuals)) await page.addScriptTag({ path: visuals });
const info = await page.evaluate((t, o) => window.init(t, o), tl, { art: pathToFileURL(path.join(ep, 'art')).href + '/' });
if (info.unknown.length) console.error('주의: visuals.js 에 대본에 없는 장면 이름이 있습니다:', info.unknown.join(', '));
if (info.missing.length) console.error('주의: art 폴더에 없는 그림:', info.missing.join(', '));

const shot = async (t, type = 'image/png') => {
  const url = await page.evaluate((t, type) => { window.renderAt(t); return document.getElementById('c').toDataURL(type, 0.93); }, t, type);
  return Buffer.from(url.split(',')[1], 'base64');
};

if (mode === 'still') {
  for (const s of (process.argv[4] || '0').split(',')) {
    fs.writeFileSync(path.join(build, `still_${s}.png`), await shot(parseFloat(s)));
    console.log('그림', path.join(build, `still_${s}.png`));
  }
} else {
  fs.mkdirSync(outDir, { recursive: true });
  const out = path.join(outDir, 'video.mp4');
  const audio = ['voice_mix.wav', 'voice.wav'].map(f => path.join(build, f)).find(f => fs.existsSync(f));
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-i', audio, '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const n = Math.ceil(tl.total * FPS);
  for (let f = 0; f < n; f++) {
    const buf = await shot(f / FPS, 'image/jpeg');
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (f % 150 === 0) console.log(`  ${f} / ${n} 장`);
  }
  ff.stdin.end();
  const code = await new Promise(r => ff.on('close', r));
  if (code) { console.error('ffmpeg 가 실패했습니다.'); await browser.close(); process.exit(1); }
  console.log(`완성: ${out}  (${width}x${height}, ${tl.total.toFixed(1)}초, 소리 ${path.basename(audio)})`);
}
await browser.close();
