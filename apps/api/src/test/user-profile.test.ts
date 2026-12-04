import { describe, expect, test } from "vite-plus/test";

import { setupApp } from "./app";
import { withRollback } from "./db";
import { createUser, follow } from "./fixtures";

describe("GET /api/users/:userId", () => {
	test("ユーザーを、フォロワー数とフォロー数つきで返す", async () => {
		await withRollback(async (db) => {
			const { get } = await setupApp(db);
			const me = await createUser(db, "me");
			const target = await createUser(db, "target");
			const fan = await createUser(db, "fan");
			await follow(db, me.id, target.id);
			await follow(db, fan.id, target.id);
			await follow(db, target.id, me.id);

			const res = await get(`/api/users/${target.id}`, me.id);

			expect(res.status).toBe(200);
			expect(await res.json()).toEqual({
				id: target.id,
				createdAt: expect.any(String),
				name: "target",
				updatedAt: expect.any(String),
				username: "target",
				bio: null,
				location: null,
				website: null,
				profileImageUrl: null,
				followerCount: 2,
				followeeCount: 1,
				isFollowing: true,
				canFollow: true,
			});
		});
	});

	test("フォローしていない相手なら isFollowing は false", async () => {
		await withRollback(async (db) => {
			const { get } = await setupApp(db);
			const me = await createUser(db, "me");
			const target = await createUser(db, "target");
			await follow(db, target.id, me.id);

			const res = await get(`/api/users/${target.id}`, me.id);

			expect(await res.json()).toMatchObject({ isFollowing: false, canFollow: true });
		});
	});

	test("自分のプロフィールは、フォローできない", async () => {
		await withRollback(async (db) => {
			const { get } = await setupApp(db);
			const me = await createUser(db, "me");

			const res = await get(`/api/users/${me.id}`, me.id);

			expect(await res.json()).toMatchObject({ isFollowing: false, canFollow: false });
		});
	});
});
