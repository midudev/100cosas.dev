import { getCollection, type CollectionEntry } from "astro:content"

type Tip = CollectionEntry<"tips">

function navItem(tip: Tip) {
  return { slug: tip.id.slice(3), title: tip.data.title }
}

export async function getTipPaths(lang: "es" | "en") {
  const tips = await getCollection("tips")
  const local = tips
    .filter((tip) => tip.id.startsWith(`${lang}/`))
    .sort((a, b) => Number(a.data.id) - Number(b.data.id))
  const otherLang = lang === "es" ? "en" : "es"
  const alternates = new Map(
    tips.filter((tip) => tip.id.startsWith(`${otherLang}/`)).map((tip) => [tip.data.id, tip])
  )
  const byAuthor = Map.groupBy(local, (tip) => tip.data.author)
  const base = lang === "es" ? "/consejo/" : "/en/tip/"
  const otherBase = lang === "es" ? "/en/tip/" : "/consejo/"

  return local.map((entry, index) => {
    const { id, author, title, category } = entry.data
    const { slug } = navItem(entry)
    // Las ediciones reutilizan algunos números para citas de otras personas.
    const candidate = alternates.get(id)
    const translation = candidate?.data.author === author ? candidate : undefined
    const authorTips = byAuthor.get(author)!.filter((tip) => tip !== entry).slice(0, 5)

    return {
      params: { slug },
      props: {
        entry,
        total: local.length,
        canonical: `${base}${slug}/`,
        alternateUrl: translation ? `${otherBase}${navItem(translation).slug}/` : undefined,
        seoTitle: translation?.data.title === title ? `${title} · ${category}` : title,
        prev: index > 0 ? navItem(local[index - 1]!) : null,
        next: index + 1 < local.length ? navItem(local[index + 1]!) : null,
        authorTips: authorTips.map((tip) => ({ ...navItem(tip), id: tip.data.id })),
      },
    }
  })
}
