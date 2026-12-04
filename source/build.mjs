import { build } from 'esbuild';
import fs from 'node:fs';

const out = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2019',
  write: false,
  legalComments: 'none',
});
let js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const tpl = fs.readFileSync('src/template.html', 'utf8');
fs.mkdirSync('repo/www', { recursive: true });
fs.writeFileSync('repo/www/index.html', tpl.replace('/*APP_JS*/', () => js));
console.log('built', (fs.statSync('repo/www/index.html').size / 1024).toFixed(0) + ' KB');
