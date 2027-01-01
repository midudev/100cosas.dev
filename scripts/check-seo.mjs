#!/usr/bin/env bun
import assert from "node:assert/strict"
import { globSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { buildOutput as root } from "./build-output.mjs"

const read = (file) => readFileSync(join(root, file), "utf8")
const site = "https://100cosas.dev"
const pages = new Map()
const profiles = new Set()
const tips = new Map()
const titles = new Set()

for (const file of globSync("**/index.html", { cwd: root })) {
  const html = read(file)
  const url = new URL(file.slice(0, -"index.html".length).normalize("NFC"), site).href

  // Every page offers the other language: its translation, or that edition's home.
  const otherLang = url.startsWith(`${site}/en/`) ? "es" : "en"
  const switchTo = html.match(new RegExp(`<a href="([^"]+)" hreflang="${otherLang}"`))?.[1]
  const translation = html.match(new RegExp(`<link rel="alternate" hreflang="${otherLang}" href="([^"]+)"`))?.[1]
  const otherHome = otherLang === "en" ? `${site}/en/` : `${site}/`
  const profile = url.match(/\/autor\/(.+)$/)?.[1]
  const expected = translation ?? (profile ? `${otherHome}autor/${profile}` : otherHome)
  assert(switchTo, `Missing language switcher: ${url}`)
  assert.equal(new URL(switchTo, site).href, expected, `Language switcher: ${url}`)

  // Author pages exist and are linked from Article, but stay out of the sitemap.
  if (url.startsWith(`${site}/autor/`) || url.startsWith(`${site}/en/autor/`)) {
    assert(html.includes('<meta name="robots" content="noindex, follow">'), url)
    assert(html.includes(`<link rel="canonical" href="${url}">`), url)
    profiles.add(url)
    continue
  }
  if (html.includes('<meta name="robots" content="noindex')) continue

  const title = html.match(/<title>([^<]+)<\/title>/)?.[1]
  assert(title && !titles.has(title), `Missing or duplicate title: ${url}`)
  titles.add(title)
  assert.match(html, /<meta name="description" content="[^"]+"/, url)
  assert(html.includes(`<link rel="canonical" href="${url}">`), `Canonical: ${url}`)
  assert.equal(html.match(/<h1\b/g)?.length, 1, url)

  const links = [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)]
  const alternates = Object.fromEntries(links.map(([, lang, href]) => [lang, href]))
  const schemas = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map(([, json]) => JSON.parse(json))
  const article = schemas.find((schema) => schema["@type"] === "Article")
  const lang = html.match(/<html lang="([^"]+)"/)?.[1]
  assert.equal(lang, url.startsWith(`${site}/en/`) ? "en" : "es", url)
  const number = url.match(/\/(?:consejo|tip)\/(\d+)-/)?.[1]
  if (/\/(consejo|tip)\//.test(url)) {
    assert(number && !tips.has(`${lang}/${number}`), url)
    tips.set(`${lang}/${number}`, url)
    assert.equal(article?.mainEntityOfPage, url, url)
    assert.equal(article.inLanguage, lang, url)
    assert(html.includes(`<meta name="author" content="${article.author.name}">`), url)
  }
  pages.set(url, { lang, alternates, article, number })
}

const sitemap = [...read("sitemap-0.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url)
assert(pages.size > 0, "Build the site before checking SEO")
assert.deepEqual(sitemap.sort(), [...pages.keys()].sort(), "Sitemap must match indexable pages")

for (const [url, { lang, alternates, article, number }] of pages) {
  if (article) {
    const profile = article.mentions.url
    assert(profiles.has(profile), `Missing profile: ${profile}`)
    const otherLang = lang === "en" ? "es" : "en"
    const match = tips.get(`${otherLang}/${number}`)
    const otherProfile = pages.get(match)?.article?.mentions.url
    // A number alone is not a translation. The two editions sometimes cite different people.
    const translated = otherProfile && profile.split("/").at(-2) === otherProfile.split("/").at(-2)
    assert.equal(alternates[otherLang], translated ? match : undefined, url)
    if (!translated) {
      assert.deepEqual(alternates, {}, url)
      continue
    }
  }
  assert.equal(alternates[lang], url, url)
  assert.equal(alternates["x-default"], alternates.es, url)
  for (const locale of ["es", "en"]) {
    const alternate = pages.get(alternates[locale])
    assert.equal(alternate?.lang, locale, url)
    assert.deepEqual(alternate.alternates, alternates, `Non-reciprocal hreflang: ${url}`)
  }
}

console.log(`[seo] Verified ${pages.size} indexable pages and ${profiles.size} author profiles`)
