import { describe, expect, test } from "vite-plus/test";

import { setupApp } from "./app";
import { withRollback } from "./db";
import { createAccount, createPost, createUser } from "./fixtures";

const notRegistered = { status: 403, body: { message: "新規ユーザー登録が済んでいません。" } };

const writes = (
	target: { postId: string; userId: string },
	body: { content: string; name: string },
) => {
	return [
		{ method: "POST", path: "/api/posts", body: { content: body.content } },
		{
			method: "POST",
			path: `/api/posts/${target.postId}/comments`,
			body: { content: body.content },
		},
		{ method: "DELETE", path: `/api/posts/${target.postId}` },
		{ method: "PUT", path: `/api/posts/${target.postId}/like` },
		{ method: "DELETE", path: `/api/posts/${target.postId}/like` },
		{ method: "PUT", path: `/api/users/${target.userId}/follow` },
		{ method: "DELETE", path: `/api/users/${target.userId}/follow` },
		{ method: "PATCH", path: "/api/me", body: { name: body.name } },
	];
};

describe("ログイン中のユーザーとして行う操作", () => {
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
