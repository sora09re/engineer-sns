import { describe, expect, test } from "vite-plus/test";

import { setupApp } from "./app";
import { withRollback } from "./db";
import { createPost, createUser, like } from "./fixtures";

describe("GET /api/posts/:postId", () => {
	test("投稿を、投稿者・いいね・コメント数つきで返す", async () => {
		await withRollback(async (db) => {
			const { get } = await setupApp(db);
			const me = await createUser(db, "me");
			const author = await createUser(db, "author");
			const post = await createPost(db, {
				userId: author.id,
				content: "見たい投稿",
				createdAt: "2026-02-03T04:05:06Z",
			});
			await createPost(db, { userId: me.id, content: "コメント", parentPostId: post.id });
			await like(db, me.id, post.id);

			const res = await get(`/api/posts/${post.id}`, me.id);

			expect(res.status).toBe(200);
			expect(await res.json()).toEqual({
				id: post.id,
				canDelete: false,
				commentCount: 1,
				content: "見たい投稿",
				createdAt: "2026-02-03T04:05:06.000Z",
				isLiked: true,
				likeCount: 1,
				parentPostId: null,
				author: {
					id: author.id,
					createdAt: expect.any(String),
					name: "author",
					updatedAt: expect.any(String),
					username: "author",
					bio: null,
					location: null,
					website: null,
					profileImageUrl: null,
				},
			});
		});
	});

	test("コメントも、ID を指定すれば 1 件の投稿として返す", async () => {
		await withRollback(async (db) => {
			const { get } = await setupApp(db);
			const me = await createUser(db, "me");
			const post = await createPost(db, { userId: me.id, content: "親の投稿" });
			const comment = await createPost(db, {
				userId: me.id,
				content: "コメント",
				parentPostId: post.id,
			});

			const res = await get(`/api/posts/${comment.id}`, me.id);

			expect(res.status).toBe(200);
			expect(await res.json()).toMatchObject({
				id: comment.id,
				content: "コメント",
				parentPostId: post.id,
			});
		});
	});
});
