import { defineConfig, loadEnv } from "vite-plus";

export default defineConfig(({ mode }) => {
	return {
		pack: {
			entry: ["src/vercel.ts"],
			platform: "node",
			format: "esm",
			deps: { alwaysBundle: [/.*/] },
		},
		test: {
			environment: "node",
			env: loadEnv(mode, process.cwd(), ""),
			fileParallelism: false,
		},
	};
});
