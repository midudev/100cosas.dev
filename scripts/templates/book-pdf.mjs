import { chapterList, escapeHtml } from './book-epub.mjs';

export function pdfDocument(lang, book, cover, chapters) {
  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(book.title)}</title>
  <meta name="author" content="100cosas.dev">
  <style>
    @page { size: A4; margin: 17mm 18mm; }
    @page cover { margin: 0; }
    @page reading {
      @bottom-center { content: counter(page); font: 10pt sans-serif; color: #59636e; }
    }
    body { margin: 0; color: #24292e; font: 11pt/1.5 system-ui, sans-serif; }
    main { page: reading; }
    .cover { page: cover; width: 210mm; height: 297mm; }
    .cover img { width: 100%; height: 100%; max-height: none; object-fit: cover; margin: 0; }
    section { break-before: page; }
    h1, h2, h3 { line-height: 1.2; break-after: avoid; color: #171a1d; }
    h1 { margin: 0 0 .75em; border-bottom: 1px solid #d0d7de; padding-bottom: .4em; }
    p, li { orphans: 2; widows: 2; }
    a { color: #154882; }
    .meta { color: #4b5563; font-style: italic; }
    .contents { columns: 2; column-gap: 9mm; list-style: none; padding: 0; }
    .contents li { break-inside: avoid; margin: 0 0 .5em; }
    img { display: block; max-width: 100%; max-height: 130mm; margin: 1em auto; }
    pre { border: 1px solid #d0d7de; border-radius: 4px; padding: .7em; white-space: pre-wrap; overflow-wrap: anywhere; }
    code { font: 9pt ui-monospace, SFMono-Regular, Menlo, monospace; }
    blockquote { border-inline-start: 3px solid #a2aab3; margin-inline-start: 0; padding-inline-start: 1em; }
    table { border-collapse: collapse; }
    th, td { padding: .25em .5em; border: 1px solid #a2aab3; }
  </style>
</head>
<body>
  <div class="cover"><img src="${cover}" alt="${escapeHtml(book.coverAlt)}"></div>
  <main>
    <nav><h1>${book.toc}</h1>${chapterList(chapters, ({ id }) => `#${id}`)}</nav>
    ${chapters.map(({ id, title, html }) =>
      `<section id="${id}"><h1>${escapeHtml(title)}</h1>${html}</section>`
    ).join('\n')}
  </main>
</body>
</html>`;
}
