// Combines everything in src/ into one self-contained file: dist/index.html
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = f => readFileSync(root + 'src/' + f, 'utf8').trim();

export function build() {
  const css = read('style.css').replace(/url\((fonts\/[\w-]+\.woff)\)/g,
    (_, f) => `url(data:font/woff;base64,${readFileSync(root + 'src/' + f).toString('base64')})`);
  const parts = { QUESTIONS: read('questions.txt'), CSS: css, JS: read('qr.js') + '\n' + read('app.js') };
  const html = read('index.html').replace(/\{\{(QUESTIONS|CSS|JS)\}\}/g, (_, k) => parts[k]) + '\n';
  mkdirSync(root + 'dist', { recursive: true });
  writeFileSync(root + 'dist/index.html', html);
  return html.length;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(`Built dist/index.html (${Math.round(build() / 1024)} KB)`);
