import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
const files = readdirSync('dist/assets')
const read = (ext) => readFileSync('dist/assets/' + files.find((f) => f.endsWith(ext)), 'utf8')
const data = (file, mime) =>
  'data:' + mime + ';base64,' + readFileSync('dist/' + file).toString('base64')
const css = read('.css').replace(
  /url\(["']?(?:\.\/)?([^/"')]+\.woff2)["']?\)/g,
  (_, name) => 'url(' + data('assets/' + name, 'font/woff2') + ')',
)
const js = read('.js')
  .replaceAll('./stamp.webp', data('stamp.webp', 'image/webp'))
  .replaceAll('./bird.svg', data('bird.svg', 'image/svg+xml'))
  .replace(/<\/script/gi, '<\\/script')
const notices = readFileSync('THIRD-PARTY-NOTICES.txt', 'utf8').replaceAll('-->', '-- >')
writeFileSync(
  'RTI-Saathi.html',
  '<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>RTI Saathi</title><style>' +
    css +
    '</style></head><body><div id="root"></div><script type="module">' +
    js +
    '</script></body></html><!--' +
    notices +
    '-->',
)
