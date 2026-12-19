import { describe, expect, test } from "vite-plus/test";

import { routesOf, setupApp } from "./app";
import { withRollback } from "./db";
import { createAccount, createPost, createUser } from "./fixtures";

const notRegistered = { status: 403, body: { message: "新規ユーザー登録が済んでいません。" } };

const preRegistration = ["POST /api/me", "POST /api/me/profile-image"];

const writes = (
	target: { postId: string; userId: string },
	body: { content: string; name: string },
) => {
	return [
		{ method: "POST", route: "/api/posts", body: { content: body.content } },
		{ method: "POST", route: "/api/posts/:postId/comments", body: { content: body.content } },
		{ method: "DELETE", route: "/api/posts/:postId" },
		{ method: "PUT", route: "/api/posts/:postId/like" },
		{ method: "DELETE", route: "/api/posts/:postId/like" },
		{ method: "PUT", route: "/api/users/:userId/follow" },
		{ method: "DELETE", route: "/api/users/:userId/follow" },
		{ method: "PUT", route: "/api/me", body: { name: body.name } },
	].map(({ method, route, body }) => {
		const path = route.replace(":postId", target.postId).replace(":userId", target.userId);
		return { method, route, path, body };
	});
};

describe("ログイン中のユーザーとして行う操作", () => {
	test("登録前に使う操作のほかは、GET でないエンドポイントをすべて確かめる", async () => {
		await withRollback(async (db) => {
			const { app } = await setupApp(db);
			const nonGet = routesOf(app)
				.filter(({ method }) => {
					return method !== "GET";
				})
				.map(({ method, path }) => {
					return `${method} ${path}`;
				});
			const expected = nonGet.filter((route) => {
				return !preRegistration.includes(route);
			});
			const covered = writes({ postId: "p", userId: "u" }, { content: "", name: "" }).map(
				({ method, route }) => {
					return `${method} ${route}`;
				},
			);

			expect(nonGet).toEqual(expect.arrayContaining(preRegistration));
			expect(covered.toSorted()).toEqual(expected.toSorted());
		});
	});

	test("ユーザーのないアカウントの書き込みは、対象があるかや入力が正しいかによらず 403", async () => {
		await withRollback(async (db) => {
			const { send } = await setupApp(db);
			const author = await createUser(db, "author");
			const post = await createPost(db, { userId: author.id, content: "投稿" });
			const accountWithoutUser = await createAccount(db, "new@example.com");
			const requests = [
				...writes({ postId: post.id, userId: author.id }, { content: "投稿", name: "名前" }),
				...writes({ postId: post.id, userId: accountWithoutUser }, { content: " ", name: " " }),
				...["00000000-0000-0000-0000-000000000000", "not-a-uuid"].flatMap((id) => {
					return writes({ postId: id, userId: id }, { content: " ", name: " " });
				}),
			];

			const results = [];
			for (const { method, path, body } of requests) {
				const res = await send(method, path, accountWithoutUser, body);
				results.push({ method, path, status: res.status, body: await res.json() });
			}

			expect(results).toEqual(
				requests.map(({ method, path }) => {
					return { method, path, ...notRegistered };
				}),
			);
		});
	});

	test("ユーザーがあれば、対象の投稿がなくても本文が不正なことを先に 422 で返す", async () => {
		await withRollback(async (db) => {
			const { send } = await setupApp(db);
			const me = await createUser(db, "me");

			const res = await send("POST", `/api/posts/${crypto.randomUUID()}/comments`, me.id, {
				content: " ",
			});

			expect(res.status).toBe(422);
			expect(await res.json()).toEqual({ message: "本文を入力してください。" });
		});
	});
});
