import type { PostResponse } from "../presentation/responses";
import { describe, expect, test } from "vite-plus/test";

import { createApp } from "../app";
import type { Db } from "../infrastructure/db/client";
import { createTestKeys } from "./auth";
import { withRollback } from "./db";
import { createPost, createUser, follow, like } from "./fixtures";
import { storageConfig } from "./storage";

const contentsOf = async (res: Response) => {
	const posts = (await res.json()) as PostResponse[];
	return posts.map((post) => post.content);
};

const setup = async (db: Db) => {
	const keys = await createTestKeys();
	const app = createApp({ db, jwks: keys.jwks, issuer: keys.issuer, storage: storageConfig });

	const getTimeline = async (accountId: string) => {
		const token = await keys.sign({ sub: accountId });
		return app.request("/api/posts/timeline", {
			headers: { Authorization: `Bearer ${token}` },
		});
	};

	return { app, getTimeline, ...keys };
};

describe("GET /api/posts/timeline", () => {
	test("トークンがなければ 401", async () => {
		await withRollback(async (db) => {
			const { app } = await setup(db);

			const res = await app.request("/api/posts/timeline");

			expect(res.status).toBe(401);
			expect(await res.json()).toEqual({ message: "ログインしていません。" });
		});
	});

	test("ほかの鍵で署名されたトークンなら 401", async () => {
		await withRollback(async (db) => {
			const { app } = await setup(db);
			const other = await createTestKeys();
			const token = await other.sign({ sub: crypto.randomUUID() });

			const res = await app.request("/api/posts/timeline", {
				headers: { Authorization: `Bearer ${token}` },
			});

			expect(res.status).toBe(401);
		});
	});

	test("有効期限が切れたトークンなら 401", async () => {
		await withRollback(async (db) => {
			const { app, sign } = await setup(db);
			const token = await sign({ sub: crypto.randomUUID(), expiresIn: "-1m" });

			const res = await app.request("/api/posts/timeline", {
				headers: { Authorization: `Bearer ${token}` },
			});

			expect(res.status).toBe(401);
		});
	});

	test.each([
		["発行元（iss）が別の Supabase のトークン", { iss: "https://other.supabase.co/auth/v1" }],
		["対象（aud）が authenticated でないトークン", { aud: "anon" }],
	])("%sなら 401", async (_, claims) => {
		await withRollback(async (db) => {
			const { app, sign } = await setup(db);
			const me = await createUser(db, "me");
			const token = await sign({ sub: me.id, ...claims });

			const res = await app.request("/api/posts/timeline", {
				headers: { Authorization: `Bearer ${token}` },
			});

			expect(res.status).toBe(401);
		});
	});

	test.each(["/api/me", "/api/posts/timeline"])(
		"アカウント（sub）が UUID の形をしていないトークンなら %s は 401",
		async (path) => {
			await withRollback(async (db) => {
				const { app, sign } = await setup(db);
				const token = await sign({ sub: "not-a-uuid" });

				const res = await app.request(path, { headers: { Authorization: `Bearer ${token}` } });

				expect(res.status).toBe(401);
				expect(await res.json()).toEqual({ message: "ログインしていません。" });
			});
		},
	);

	test("自分の投稿が返る", async () => {
		await withRollback(async (db) => {
			const { getTimeline } = await setup(db);
			const me = await createUser(db, "me");
			await createPost(db, { userId: me.id, content: "はじめての投稿" });

			const res = await getTimeline(me.id);

			expect(res.status).toBe(200);
			expect(await contentsOf(res)).toEqual(["はじめての投稿"]);
		});
	});

	test("フォローしているユーザーの投稿も返り、フォローしていないユーザーの投稿は返らない", async () => {
		await withRollback(async (db) => {
			const { getTimeline } = await setup(db);
			const me = await createUser(db, "me");
			const followee = await createUser(db, "followee");
			const stranger = await createUser(db, "stranger");
			await follow(db, me.id, followee.id);
			await follow(db, stranger.id, me.id);
			await createPost(db, { userId: followee.id, content: "フォローしている人の投稿" });
			await createPost(db, { userId: stranger.id, content: "知らない人の投稿" });

			const res = await getTimeline(me.id);

			expect(await contentsOf(res)).toEqual(["フォローしている人の投稿"]);
		});
	});

	test("コメントは含まれない", async () => {
		await withRollback(async (db) => {
			const { getTimeline } = await setup(db);
			const me = await createUser(db, "me");
			const post = await createPost(db, { userId: me.id, content: "親の投稿" });
			await createPost(db, { userId: me.id, content: "コメント", parentPostId: post.id });

			const res = await getTimeline(me.id);

			expect(await contentsOf(res)).toEqual(["親の投稿"]);
		});
	});

	test("新しい順に並ぶ", async () => {
		await withRollback(async (db) => {
			const { getTimeline } = await setup(db);
			const me = await createUser(db, "me");
			const followee = await createUser(db, "followee");
			await follow(db, me.id, followee.id);
			await createPost(db, { userId: me.id, content: "2番目", createdAt: "2026-01-02T00:00:00Z" });
			await createPost(db, {
				userId: followee.id,
				content: "最新",
				createdAt: "2026-01-03T00:00:00Z",
			});
			await createPost(db, {
				userId: followee.id,
				content: "最古",
				createdAt: "2026-01-01T00:00:00Z",
			});

			const res = await getTimeline(me.id);

			expect(await contentsOf(res)).toEqual(["最新", "2番目", "最古"]);
		});
	});

	test("投稿者のユーザー、いいね、コメント数を含む", async () => {
		await withRollback(async (db) => {
			const { getTimeline } = await setup(db);
			const me = await createUser(db, "me");
			const fan = await createUser(db, "fan");
			const post = await createPost(db, {
				userId: me.id,
				content: "```ts\nconsole.log(1)\n```",
				createdAt: "2026-01-02T03:04:05Z",
			});
			await createPost(db, { userId: fan.id, content: "コメント1", parentPostId: post.id });
			await createPost(db, { userId: fan.id, content: "コメント2", parentPostId: post.id });
			await like(db, fan.id, post.id);

			const res = await getTimeline(me.id);

			expect(await res.json()).toEqual([
				{
					id: post.id,
					can_delete: true,
					comment_count: 2,
					content: "```ts\nconsole.log(1)\n```",
					created_at: "2026-01-02T03:04:05.000Z",
					is_liked: false,
					like_count: 1,
					parent_post_id: null,
					user_id: me.id,
					users: {
						id: me.id,
						created_at: expect.any(String),
						name: "me",
						updated_at: expect.any(String),
						username: "me",
						bio: null,
						location: null,
						website: null,
						profile_image_url: null,
					},
				},
			]);
		});
	});
});
