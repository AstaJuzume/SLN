import { cp, readFile, writeFile } from 'node:fs/promises';

const file = path => new URL('../' + path, import.meta.url);
const output = await readFile(file('dist/index.html'), 'utf8');
const tags = output.match(/<(?:script\b[^>]*\/SLN\/pages-assets\/[^>]*><\/script>|link\b[^>]*\/SLN\/pages-assets\/[^>]*>)/g);
if (!tags?.some(tag => tag.startsWith('<script'))) throw new Error('GitHub Pages build entry not found');
const html = output.replace(/<!-- pages-entry -->|<!-- \/pages-entry -->/g, '')
  .replace(/<(?:script\b[^>]*\/SLN\/pages-assets\/[^>]*><\/script>|link\b[^>]*\/SLN\/pages-assets\/[^>]*>)/g, '')
  .replace('</head>', '    <!-- pages-entry -->\n    ' + tags.join('\n    ') + '\n    <!-- /pages-entry -->\n  </head>');
await cp(file('dist/pages-assets'), file('pages-assets'), { recursive: true });
await writeFile(file('index.html'), html.replace(/^[ \t]*\r?\n/gm, ''));
await writeFile(file('404.html'), html.replace(/^[ \t]*\r?\n/gm, ''));
await writeFile(file('.nojekyll'), '');
