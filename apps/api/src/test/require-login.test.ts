import { describe, expect, test } from "vite-plus/test";

import { fillParams, routesOf, setupApp } from "./app";
import { withRollback } from "./db";

describe("ログインが必要なエンドポイント", () => {
	test("どのエンドポイントも、トークンがなければ 401", async () => {
		await withRollback(async (db) => {
			const { app } = await setupApp(db);
			const routes = routesOf(app);
			expect(routes).not.toEqual([]);

			const results = [];
			for (const { method, path } of routes) {
				const res = await app.request(fillParams(path, crypto.randomUUID()), { method });
				results.push({ method, path, status: res.status, body: await res.json() });
			}

			expect(results).toEqual(
				routes.map((route) => {
					return { ...route, status: 401, body: { message: "ログインしていません。" } };
				}),
			);
		});
	});
});
