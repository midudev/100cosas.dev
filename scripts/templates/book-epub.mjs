import { strToU8, zipSync } from 'fflate';

export function escapeHtml(text) {
  return String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

export function chapterList(chapters, href) {
  return `<ol class="contents">${chapters.map(chapter =>
    `<li><a href="${href(chapter)}">${escapeHtml(chapter.title)}</a></li>`
  ).join('')}</ol>`;
}

const bookCss = `
body { line-height: 1.5; }
img { display: block; max-width: 100%; height: auto; margin: 1em auto; }
h1, h2, h3 { line-height: 1.2; }
.meta { font-style: italic; }
.contents { list-style: none; padding-left: 0; }
.contents li { margin: .4em 0; }
pre { white-space: pre-wrap; overflow-wrap: anywhere; padding: .7em; }
.shiki { background: #fff; color: #24292e; border: 1px solid #d0d7de; }
code { font-family: monospace; }
blockquote { border-inline-start: .2em solid #999; padding-inline-start: 1em; margin-inline-start: 0; }
th, td { padding: .25em .5em; border: 1px solid #999; }
table { border-collapse: collapse; }
`;

export function buildEpub({ lang, book, cover, chapters, images }) {
  const escape = escapeHtml;
  const files = {
    mimetype: [strToU8('application/epub+zip'), { level: 0 }],
  };
  const add = (name, body) => { files[name] = strToU8(body); };
  const doc = (title, html) => `<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="${lang}" xml:lang="${lang}">
<head><title>${escape(title)}</title><link rel="stylesheet" href="book.css" /></head>
<body>${html}</body></html>`;

  add('META-INF/container.xml', `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
<rootfiles><rootfile full-path="EPUB/book.opf" media-type="application/oebps-package+xml" /></rootfiles></container>`);
  add('EPUB/book.css', bookCss);
  files['EPUB/cover.jpg'] = cover;
  add('EPUB/cover.xhtml', doc(book.title, `<img src="cover.jpg" alt="${escape(book.coverAlt)}" />`));
  add('EPUB/nav.xhtml', doc(book.toc, `<nav epub:type="toc" id="toc"><h1>${book.toc}</h1>
${chapterList(chapters, ({ id }) => `${id}.xhtml`)}</nav>
<nav epub:type="landmarks" hidden="hidden"><ol>
<li><a epub:type="cover" href="cover.xhtml">${escape(book.coverAlt)}</a></li>
<li><a epub:type="toc" href="nav.xhtml#toc">${book.toc}</a></li>
<li><a epub:type="bodymatter" href="intro.xhtml">${book.intro}</a></li>
</ol></nav>`));

  for (const chapter of chapters) {
    add(`EPUB/${chapter.id}.xhtml`, doc(chapter.title, `<h1>${escape(chapter.title)}</h1>${chapter.html}`));
  }
  for (const { href, bytes } of images) files[`EPUB/${href}`] = bytes;

  add('EPUB/book.opf', `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="book-id" xml:lang="${lang}">
<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
  <dc:identifier id="book-id">${book.url}#book</dc:identifier>
  <dc:title>${escape(book.title)}</dc:title>
  <dc:language>${lang}</dc:language>
  <dc:creator>100cosas.dev</dc:creator>
  <dc:publisher>100cosas.dev</dc:publisher>
  <dc:description>${escape(book.description)}</dc:description>
  <dc:rights>CC BY-NC 4.0</dc:rights>
  <meta property="dcterms:modified">${new Date().toISOString().replace(/\.\d+Z$/, 'Z')}</meta>
</metadata>
<manifest>
  <item id="cover-image" href="cover.jpg" media-type="image/jpeg" properties="cover-image" />
  <item id="cover" href="cover.xhtml" media-type="application/xhtml+xml" />
  <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav" />
  <item id="css" href="book.css" media-type="text/css" />
  ${chapters.map(({ id }) => `<item id="${id}" href="${id}.xhtml" media-type="application/xhtml+xml" />`).join('\n')}
  ${images.map(({ href, mime }, index) => `<item id="image-${index}" href="${href}" media-type="${mime}" />`).join('\n')}
</manifest>
<spine>
  <itemref idref="cover" />
  <itemref idref="nav" />
  ${chapters.map(({ id }) => `<itemref idref="${id}" />`).join('\n')}
</spine>
</package>`);
  return zipSync(files, { level: 6 });
}
