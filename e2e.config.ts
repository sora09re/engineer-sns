import { web } from "@e2e-dev/web";
import { defineConfig } from "e2e";

import { api, supabase } from "./e2e/support/services";

const WEB_PORT = 5179;
const API_PORT = 8788;

export default defineConfig({
	tests: "e2e/**/*.e2e.ts",
	fullyParallel: true,
	retries: 0,
	assertionTimeout: 15_000,
	services: { api: api(API_PORT), supabase },
	targets: [
		{
			name: "desktop",
			engine: web({
				viewport: { width: 1280, height: 800 },
				locale: "ja-JP",
				timezoneId: "Asia/Tokyo",
			}),
			app: {
				url: `http://localhost:${WEB_PORT}`,
				command: {
					executable: "pnpm",
					args: [
						"--filter",
						"@engineer-sns/web",
						"dev",
						"--port",
						String(WEB_PORT),
						"--strictPort",
					],
					env: { API_PORT: String(API_PORT) },
					log: ".e2e/logs/web.log",
				},
			},
		},
	],
});
