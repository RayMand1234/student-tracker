// Builds dashboard/index.html (the published page) from page.html with derive.mjs inlined.
// `node scripts/build-dashboard.mjs` writes it; tests import buildDashboard() to check it's current.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const dir = new URL('../dashboard/', import.meta.url);
const MARK = '/* @inline derive.mjs */';

export function buildDashboard() {
  const page = fs.readFileSync(new URL('page.html', dir), 'utf8');
  const derive = fs.readFileSync(new URL('derive.mjs', dir), 'utf8').replace(/^export /gm, '');
  if (!page.includes(MARK)) throw new Error(`page.html lacks ${MARK}`);
  if (!page.includes(FONTS)) throw new Error(`page.html lacks ${FONTS}`);
  return page.replace(MARK, () => derive.trimEnd()).replace(FONTS, fontFaces);
}

// Secular One (SIL Open Font License 1.1, from Google Fonts), embedded because the page may make no
// outside request. Hebrew and Latin subsets only; the ranges are Google's.
const FONTS = '/* @inline fonts */';
const SUBSETS = [
  ['hebrew', 'U+0307-0308, U+0590-05FF, U+200C-2010, U+20AA, U+25CC, U+FB1D-FB4F'],
  ['latin', 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD'],
];
const fontFaces = () => SUBSETS.map(([name, range]) => {
  const b64 = fs.readFileSync(new URL(`fonts/secular-one-${name}.woff2`, dir)).toString('base64');
  return `@font-face { font-family: "Secular One"; font-display: swap; src: url(data:font/woff2;base64,${b64}) format("woff2"); unicode-range: ${range}; }`;
}).join('\n');

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fs.writeFileSync(new URL('index.html', dir), buildDashboard());
}
