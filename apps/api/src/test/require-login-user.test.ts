import { describe, expect, test } from "vite-plus/test";

import { setupApp } from "./app";
import { withRollback } from "./db";
import { createAccount, createPost, createUser } from "./fixtures";

describe("ログイン中のユーザーとして行う操作", () => {
	const missingId = crypto.randomUUID();
	const notRegistered = { status: 403, body: { message: "新規ユーザー登録が済んでいません。" } };
	const postNotFound = { status: 404, body: { message: "投稿が見つかりません。" } };
	const emptyContent = { status: 422, body: { message: "本文を入力してください。" } };

	const operations = (accountId: string) => {
		return [
			{
				name: "投稿",
				method: "POST",
				path: "/api/posts",
				body: { content: " " },
				expected: emptyContent,
			},
			{
				name: "コメント",
				method: "POST",
				path: `/api/posts/${missingId}/comments`,
				body: { content: " " },
				expected: emptyContent,
			},
			{
				name: "投稿の削除",
				method: "DELETE",
				path: `/api/posts/${missingId}`,
				expected: notRegistered,
			},
			{
				name: "いいね",
				method: "PUT",
				path: `/api/posts/${missingId}/like`,
				expected: postNotFound,
			},
			{
				name: "フォロー",
				method: "PUT",
				path: `/api/users/${accountId}/follow`,
				expected: { status: 422, body: { message: "自分はフォローできません。" } },
			},
			{
				name: "ユーザーの編集",
				method: "PATCH",
				path: "/api/me",
				body: { name: " " },
				expected: notRegistered,
			},
		];
	};

	test("ユーザーのないアカウントは、対象があり入力が正しくても 403", async () => {
		await withRollback(async (db) => {
			const { send } = await setupApp(db);
			const author = await createUser(db, "author");
			const post = await createPost(db, { userId: author.id, content: "投稿" });
			const accountWithoutUser = await createAccount(db, "new@example.com");
			const requests = [
				{ method: "POST", path: "/api/posts", body: { content: "投稿" } },
				{ method: "POST", path: `/api/posts/${post.id}/comments`, body: { content: "コメント" } },
				{ method: "DELETE", path: `/api/posts/${post.id}` },
				{ method: "PUT", path: `/api/posts/${post.id}/like` },
				{ method: "PUT", path: `/api/users/${author.id}/follow` },
				{ method: "PATCH", path: "/api/me", body: { name: "名前" } },
			];

			for (const { method, path, body } of requests) {
				const res = await send(method, path, accountWithoutUser, body);
				expect({ method, path, status: res.status, body: await res.json() }).toEqual({
					method,
					path,
					...notRegistered,
				});
			}
		});
	});

	test("ユーザーのないアカウントで、対象がなく入力が不正なときのエラー", async () => {
		await withRollback(async (db) => {
			const { send } = await setupApp(db);
			const accountWithoutUser = crypto.randomUUID();

			for (const { name, method, path, body, expected } of operations(accountWithoutUser)) {
				const res = await send(method, path, accountWithoutUser, body);
				expect({ name, status: res.status, body: await res.json() }).toEqual({
					name,
					...expected,
				});
			}
		});
	});

	test.each(["00000000-0000-0000-0000-000000000000", "not-a-uuid"])(
		"ユーザーのないアカウントで、ID（%s）の投稿やユーザーがないときのステータス",
		async (id) => {
			await withRollback(async (db) => {
				const { send } = await setupApp(db);
				const accountWithoutUser = crypto.randomUUID();
				const requests = [
					{
						method: "POST",
						path: `/api/posts/${id}/comments`,
						body: { content: "こんにちは" },
						status: 403,
					},
					{ method: "DELETE", path: `/api/posts/${id}`, status: 403 },
					{ method: "PUT", path: `/api/posts/${id}/like`, status: 404 },
					{ method: "DELETE", path: `/api/posts/${id}/like`, status: 204 },
					{ method: "PUT", path: `/api/users/${id}/follow`, status: 403 },
					{ method: "DELETE", path: `/api/users/${id}/follow`, status: 204 },
				];

				for (const { method, path, body, status } of requests) {
					const res = await send(method, path, accountWithoutUser, body);
					expect({ path, method, status: res.status }).toEqual({ path, method, status });
				}
			});
		},
	);

	test("ユーザーがあれば、対象の投稿がなくても本文が不正なことを先に 422 で返す", async () => {
		await withRollback(async (db) => {
			const { send } = await setupApp(db);
			const me = await createUser(db, "me");

			const res = await send("POST", `/api/posts/${missingId}/comments`, me.id, {
				content: " ",
			});

			expect(res.status).toBe(422);
			expect(await res.json()).toEqual({ message: "本文を入力してください。" });
		});
	});
});
