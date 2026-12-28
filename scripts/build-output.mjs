import { statSync } from "node:fs"
import { join } from "node:path"

// Astro con el adaptador de Cloudflare puede dejar ambas salidas al cambiar de versión.
const directories = ["dist/client", ".cloudflare/output/v1/workers/default/assets"]
const outputs = directories.map((dir) => ({
  dir,
  modified: statSync(join(dir, "index.html"), { throwIfNoEntry: false })?.mtimeMs ?? 0,
}))
const latest = outputs.sort((a, b) => b.modified - a.modified)[0]
if (!latest.modified) throw new Error("Run `bun run build` before checking the site")

export const buildOutput = latest.dir
