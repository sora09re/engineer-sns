import { describe, expect, test } from "vite-plus/test";

import { fillParams, routesOf, setupApp } from "./app";
import { withRollback } from "./db";
import { createUser } from "./fixtures";

const postNotFound = { status: 404, body: { message: "投稿が見つかりません。" } };
const userNotFound = { status: 404, body: { message: "ユーザーが見つかりません。" } };
const empty = { status: 200, body: [] };
const emptyPage = { status: 200, body: { items: [], nextCursor: null } };
const noContent = { status: 204, body: "" };

const expected: Record<string, { status: number; body: unknown }> = {
	"GET /api/posts/:postId": postNotFound,
	"GET /api/posts/:postId/comments": emptyPage,
	"POST /api/posts/:postId/comments": postNotFound,
	"DELETE /api/posts/:postId": postNotFound,
	"PUT /api/posts/:postId/like": postNotFound,
	"DELETE /api/posts/:postId/like": noContent,
	"GET /api/users/:userId": userNotFound,
	"GET /api/users/:userId/posts": emptyPage,
	"PUT /api/users/:userId/follow": userNotFound,
	"DELETE /api/users/:userId/follow": noContent,
	"GET /api/users/:userId/followers": empty,
	"GET /api/users/:userId/followees": empty,
};

const bodies: Record<string, unknown> = {
	"POST /api/posts/:postId/comments": { content: "コメント" },
};

describe("パスに投稿やユーザーの ID をとるエンドポイント", () => {
	test.each(["00000000-0000-0000-0000-000000000000", "not-a-uuid"])(
		"ID（%s）の投稿やユーザーがなければ、どのエンドポイントも表のとおりに返す",
		async (id) => {
			await withRollback(async (db) => {
				const { app, send } = await setupApp(db);
				const me = await createUser(db, "me");
				const routes = routesOf(app).filter(({ path }) => {
					return path.includes("/:");
				});

				const results: Record<string, { status: number; body: unknown }> = {};
				for (const { method, path } of routes) {
					const key = `${method} ${path}`;
					const res = await send(method, fillParams(path, id), me.id, bodies[key]);
					const text = await res.text();
					results[key] = {
						status: res.status,
						body: text === "" ? "" : (JSON.parse(text) as unknown),
					};
				}

				expect(results).toEqual(expected);
			});
		},
	);
});
