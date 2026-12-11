import { mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import matter from 'gray-matter';
import { Marked } from 'marked';
import { bundledLanguages, createHighlighter } from 'shiki';
import sharp from 'sharp';
import books from '../src/data/books.json' with { type: 'json' };
import { bookIntroduction } from './templates/book-introduction.mjs';
import { buildEpub, escapeHtml } from './templates/book-epub.mjs';
import { pdfDocument } from './templates/book-pdf.mjs';

const { values: args } = parseArgs({
  options: {
    lang: { type: 'string', multiple: true },
    format: { type: 'string', multiple: true },
    'output-dir': { type: 'string', default: 'public' },
  },
});
const languages = new Set(args.lang ?? Object.keys(books));
const formats = new Set(args.format ?? ['epub', 'pdf']);
for (const lang of languages) {
  if (!Object.hasOwn(books, lang)) throw new Error(`Unsupported language: ${lang}`);
}
for (const format of formats) {
  if (!['epub', 'pdf'].includes(format)) throw new Error(`Unsupported format: ${format}`);
}

const dist = resolve(args['output-dir']);
const content = new URL('../src/content/', import.meta.url);
const publicDir = new URL('../public/', import.meta.url);
const dataUrl = (bytes, mime) => `data:${mime};base64,${bytes.toString('base64')}`;
const mimeTypes = new Map([
  ['.svg', 'image/svg+xml'], ['.png', 'image/png'], ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'], ['.gif', 'image/gif'], ['.webp', 'image/webp'],
]);
const imageCache = new Map();
const authorFiles = new Map();

async function loadImage(src, index) {
  const url = new URL(src, 'https://100cosas.dev');
  if (url.origin !== 'https://100cosas.dev' || !src.startsWith('/')) {
    throw new Error(`Book images must be stored in public/: ${src}`);
  }
  const file = url.pathname.replace(/^\/images\/diagrams\/(?!light\/)/, '/images/diagrams/light/');
  const ext = extname(file);
  const mime = mimeTypes.get(ext);
  if (!mime) throw new Error(`Unsupported book image: ${src}`);
  const bytes = await readFile(new URL(file.slice(1), publicDir));
  const usePng = formats.has('epub') && ext === '.webp';
  let epubBytes = bytes;
  if (formats.has('epub') && ext === '.svg') {
    // Leanpub's SVG validator requires an explicit MIME type on style elements.
    epubBytes = Buffer.from(bytes.toString('utf8').replace(/<style\b([^>]*)>/g, (tag, attributes) =>
      /(?:^|\s)type\s*=/.test(attributes) ? tag : `<style type="text/css"${attributes}>`
    ));
  } else if (usePng) {
    epubBytes = await sharp(bytes).png().toBuffer();
  }
  return {
    href: `images/image-${index}${usePng ? '.png' : ext}`,
    mime: usePng ? 'image/png' : mime,
    bytes: epubBytes,
    pdfSrc: formats.has('pdf') ? dataUrl(bytes, mime) : '',
  };
}

async function readTips(lang) {
  const directory = new URL(`tips/${lang}/`, content);
  const files = (await readdir(directory)).filter(file => file.endsWith('.md'));
  const tips = await Promise.all(files.map(async file => {
    const { data, content: body } = matter(await readFile(new URL(file, directory), 'utf8'));
    if (!authorFiles.has(data.author)) {
      authorFiles.set(data.author, readFile(new URL(`authors/${data.author}.json`, content), 'utf8').then(JSON.parse));
    }
    const author = await authorFiles.get(data.author);
    return { ...data, author: author.name, body };
  }));
  tips.sort((a, b) => Number(a.id) - Number(b.id));
  if (tips.length !== 100 || tips.some(({ id }, i) => Number(id) !== i + 1)) {
    throw new Error(`Expected tips 1–100 in the ${lang} edition`);
  }
  return tips;
}

const editions = await Promise.all([...languages].map(async lang => ({
  lang,
  tips: await readTips(lang),
})));
const fenceLanguage = lang => (lang ?? '').trim().split(/\s+/, 1)[0];
const codeLanguages = [...new Set(editions.flatMap(({ tips }) => tips.flatMap(({ body }) =>
  [...body.matchAll(/^\s*(?:`{3,}|~{3,})\s*([^\s`~]+)[^\n]*$/gm)].map(match => match[1])
)))];
const highlighter = await createHighlighter({
  themes: ['github-light'],
  langs: codeLanguages.filter(lang => Object.hasOwn(bundledLanguages, lang)),
});
const loadedLanguages = new Set(highlighter.getLoadedLanguages());

function renderChapters(lang, tips) {
  const book = books[lang];
  const images = new Set();
  const parser = new Marked({
    renderer: {
      code({ text, lang: info }) {
        const language = fenceLanguage(info);
        return highlighter.codeToHtml(text, {
          lang: loadedLanguages.has(language) ? language : 'text',
          theme: 'github-light',
        });
      },
      image({ href, text, title }) {
        images.add(href);
        return `<img src="${escapeHtml(href)}" alt="${escapeHtml(text)}"${title ? ` title="${escapeHtml(title)}"` : ''} />`;
      },
      link({ href, title, tokens }) {
        const target = href.startsWith('/') ? new URL(href, book.url).href : href;
        return `<a href="${escapeHtml(target)}"${title ? ` title="${escapeHtml(title)}"` : ''}>${this.parser.parseInline(tokens)}</a>`;
      },
      br: () => '<br />',
      hr: () => '<hr />\n',
    },
  });
  const chapters = [{
    id: 'intro',
    title: book.intro,
    html: `${bookIntroduction(lang)}
<p><a href="${book.url}">100cosas.dev</a> · ${book.license} <a href="https://creativecommons.org/licenses/by-nc/4.0/">CC BY-NC 4.0</a></p>`,
  }, ...tips.map(tip => ({
    id: `tip-${tip.id}`,
    title: `${tip.id}. ${tip.title}`,
    html: `<p class="meta">${book.inspiredBy} ${escapeHtml(tip.author)} · ${escapeHtml(tip.category)}</p>${parser.parse(tip.body)}`,
  }))];
  return { chapters, images };
}

async function prepareEdition({ lang, tips }) {
  const { chapters, images } = renderChapters(lang, tips);
  const resources = new Map(await Promise.all([...images].map(async src => {
    if (!imageCache.has(src)) imageCache.set(src, loadImage(src, imageCache.size + 1));
    return [escapeHtml(src), await imageCache.get(src)];
  })));
  function chaptersFor(format) {
    return chapters.map(chapter => ({
      ...chapter,
      html: chapter.html.replace(/(<img\s+src=")([^"]+)"/g, (_, prefix, src) => {
        const image = resources.get(src);
        if (!image) throw new Error(`Unresolved book image: ${src}`);
        return `${prefix}${format === 'epub' ? image.href : image.pdfSrc}"`;
      }),
    }));
  }
  return { lang, chaptersFor, images: [...resources.values()] };
}

await mkdir(dist, { recursive: true });
const staging = await mkdtemp(join(dist, '.book-export-'));
let browser;
try {
  const prepared = await Promise.all(editions.map(prepareEdition));
  if (formats.has('pdf')) {
    const { default: puppeteer } = await import('puppeteer');
    browser = await puppeteer.launch({ headless: 'shell' });
  }
  const page = await browser?.newPage();
  const files = [];
  for (const { lang, chaptersFor, images } of prepared) {
    const book = books[lang];
    const cover = await readFile(new URL(`./assets/${book.coverFile}`, import.meta.url));
    for (const format of formats) {
      const filename = `100cosas-${lang}.${format}`;
      const path = join(staging, filename);
      const chapters = chaptersFor(format);
      if (format === 'epub') {
        await writeFile(path, buildEpub({ lang, book, cover, chapters, images }));
      } else {
        await page.setContent(pdfDocument(lang, book, dataUrl(cover, 'image/jpeg'), chapters));
        await page.pdf({ path, preferCSSPageSize: true, printBackground: true, outline: true, tagged: true });
      }
      files.push(filename);
    }
  }
  for (const file of files) {
    await rename(join(staging, file), join(dist, file));
    console.log(`Generated ${join(dist, file)}`);
  }
} finally {
  highlighter.dispose();
  try {
    await browser?.close();
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
}
