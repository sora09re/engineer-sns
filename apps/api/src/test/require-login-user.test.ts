import { describe, expect, test } from "vite-plus/test";

import { setupApp } from "./app";
import { withRollback } from "./db";
import { createAccount, createPost, createUser } from "./fixtures";

describe("ログイン中のユーザーとして行う操作", () => {
	const notRegistered = { status: 403, body: { message: "新規ユーザー登録が済んでいません。" } };

	const writes = (postId: string, userId: string) => {
		return [
			{ method: "POST", path: "/api/posts", body: { content: "投稿" } },
			{ method: "POST", path: `/api/posts/${postId}/comments`, body: { content: "コメント" } },
			{ method: "DELETE", path: `/api/posts/${postId}` },
			{ method: "PUT", path: `/api/posts/${postId}/like` },
			{ method: "PUT", path: `/api/users/${userId}/follow` },
			{ method: "PATCH", path: "/api/me", body: { name: "名前" } },
		];
	};

	const invalidBodies = (accountId: string) => {
		return [
			{ method: "POST", path: "/api/posts", body: { content: " " } },
			{
				method: "POST",
				path: `/api/posts/${crypto.randomUUID()}/comments`,
				body: { content: " " },
			},
			{ method: "PUT", path: `/api/users/${accountId}/follow` },
			{ method: "PATCH", path: "/api/me", body: { name: " " } },
		];
	};

	const expectNotRegistered = async (
		send: (method: string, path: string, accountId: string, body?: unknown) => Promise<Response>,
		accountId: string,
		requests: { method: string; path: string; body?: unknown }[],
	) => {
		for (const { method, path, body } of requests) {
			const res = await send(method, path, accountId, body);
			expect({ method, path, status: res.status, body: await res.json() }).toEqual({
				method,
				path,
				...notRegistered,
			});
		}
	};

	test("ユーザーのないアカウントは、対象があり入力が正しくても 403", async () => {
		await withRollback(async (db) => {
			const { send } = await setupApp(db);
			const author = await createUser(db, "author");
			const post = await createPost(db, { userId: author.id, content: "投稿" });
			const accountWithoutUser = await createAccount(db, "new@example.com");

			await expectNotRegistered(send, accountWithoutUser, writes(post.id, author.id));
		});
	});

	test("ユーザーのないアカウントは、本文の形が正しければ、値が不正でも 403", async () => {
		await withRollback(async (db) => {
			const { send } = await setupApp(db);
			const accountWithoutUser = crypto.randomUUID();

			await expectNotRegistered(send, accountWithoutUser, invalidBodies(accountWithoutUser));
		});
	});

	test.each(["00000000-0000-0000-0000-000000000000", "not-a-uuid"])(
		"ユーザーのないアカウントは、ID（%s）の投稿やユーザーがなくても 403",
		async (id) => {
			await withRollback(async (db) => {
				const { send } = await setupApp(db);
				const accountWithoutUser = crypto.randomUUID();

				await expectNotRegistered(send, accountWithoutUser, writes(id, id));
			});
		},
	);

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
