import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, cpSync } from 'node:fs';
const OUT = process.argv[2] || '../lumora-site';
const out = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: ['es2020'], write: false, legalComments: 'none', charset: 'utf8' });
const font = readFileSync('node_modules/geist/dist/fonts/geist-sans/Geist-Variable.woff2').toString('base64');
const css = readFileSync('src/style.css', 'utf8').replace('__FONT__', font);
let html = readFileSync('src/page.html', 'utf8')
  .replace('<style>/*__CSS__*/</style>', '<link rel="stylesheet" href="style.css">')
  .replace('<script>/*__JS__*/</script>', '<script src="script.js" defer></script>');
mkdirSync(OUT, { recursive: true });
writeFileSync(OUT + '/index.html', html); writeFileSync(OUT + '/style.css', css); writeFileSync(OUT + '/script.js', out.outputFiles[0].text);
console.log('built', OUT);
