import { describe, expect, test } from "vite-plus/test";

import { fillParams, routesOf, setupApp } from "./app";
import { withRollback } from "./db";
import { createUser } from "./fixtures";

describe("本文を受け取るエンドポイント（POST と PUT /api/me）", () => {
	test("どのエンドポイントも、本文が JSON として読めなければ 400", async () => {
		await withRollback(async (db) => {
			const { app, sign } = await setupApp(db);
			const me = await createUser(db, "me");
			const token = await sign({ sub: me.id });
			const routes = routesOf(app).filter(({ method, path }) => {
				return method === "POST" || (method === "PUT" && path === "/api/me");
			});
			expect(routes).not.toEqual([]);

			const results = [];
			for (const { method, path } of routes) {
				const res = await app.request(fillParams(path, crypto.randomUUID()), {
					method,
					headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
					body: "{ content: これは JSON ではない",
				});
				results.push({ method, path, status: res.status, body: await res.json() });
			}

			expect(results).toEqual(
				routes.map((route) => {
					return {
						...route,
						status: 400,
						body: { message: "リクエストの形式が正しくありません。" },
					};
				}),
			);
		});
	});
});
