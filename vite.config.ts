import { defineConfig } from "vite-plus";
import type { OxlintOverride } from "vite-plus/lint";

const ignorePatterns = [
	"**/dist/**",
	"**/node_modules/**",
	"apps/web/src/app/routeTree.gen.ts",
	"supabase/.temp/**",
];

const layers = (...names: string[]) => {
	return names.flatMap((name) => [`**/${name}`, `**/${name}/**`]);
};

const restrictImports = (
	layer: string,
	forbiddenLayers: string[],
	forbiddenPackages: string[] = [],
): OxlintOverride => {
	return {
		files: [`apps/api/src/${layer}/**`],
		rules: {
			"no-restricted-imports": [
				"error",
				{
					patterns: [
						{
							group: layers(...forbiddenLayers),
							message: `${layer} から ${forbiddenLayers.join(" / ")} は import しない。依存は内側にだけ向ける。`,
						},
						...forbiddenPackages.map((name) => {
							return {
								group: [name, `${name}/*`],
								message: `${layer} は ${name} に依存しない。`,
							};
						}),
					],
				},
			],
		},
	};
};

const frameworkPackages = ["hono", "drizzle-orm", "postgres", "jose"];
const shared = "@engineer-sns/shared";

export default defineConfig({
	lint: {
		ignorePatterns,
		jsPlugins: [
			"./lint/no-comments.ts",
			"./lint/no-manual-mutation-notice.ts",
			"./lint/no-internal-mock.ts",
		],
		rules: {
			"local/no-comments": "error",
			"mutation-notice/no-manual": "error",
		},
		overrides: [
			{
				files: ["apps/web/**/*.test.tsx"],
				rules: { "test-mock/no-internal": "error" },
			},
			restrictImports(
				"domain",
				["application", "infrastructure", "presentation", "app"],
				frameworkPackages,
			),
			restrictImports(
				"application",
				["infrastructure", "presentation", "app"],
				[...frameworkPackages, shared],
			),
			restrictImports("presentation", ["infrastructure", "app"], [shared]),
			restrictImports("infrastructure", ["presentation", "app"], [shared]),
		],
	},
	fmt: {
		ignorePatterns,
		useTabs: true,
		singleQuote: false,
	},
	staged: {
		"*.{js,ts,cjs,mjs,mts,d.cts,d.mts,jsx,tsx,json,jsonc,md}": "vp check --fix --deny-warnings",
	},
});
