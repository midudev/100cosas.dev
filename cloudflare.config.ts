import { bindings, defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "100cosas-dev",
		compatibilityDate: "2026-04-23",
		compatibilityFlags: [
			"global_fetch_strictly_public",
		],
		entrypoint: "@astrojs/cloudflare/entrypoints/server",
		observability: {
			enabled: true,
		},
		domains: [
			"100cosas.dev",
		],
		env: {
			SESSION: bindings.kv({
				id: "92f64d74d24f4f5eaa2eeaf1e6bb487c",
			}),
			ASSETS: bindings.assets(),
		},
	},
});
