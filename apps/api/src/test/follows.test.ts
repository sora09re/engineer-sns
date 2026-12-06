import type { ProfileResponse, UserPageResponse } from "./app";
import { describe, expect, test } from "vite-plus/test";

import { setupApp } from "./app";
import { withRollback } from "./db";
import { createUser, follow } from "./fixtures";

const setup = async (db: Parameters<typeof setupApp>[0]) => {
	const app = await setupApp(db);
	const me = await createUser(db, "me");
	const target = await createUser(db, "target");
	const isFollowing = async (accountId: string, userId: string) => {
		const res = await app.get(`/api/users/${userId}`, accountId);
		return ((await res.json()) as ProfileResponse).relation === "following";
	};
	const page = async (path: string) => {
		const res = await app.get(path, me.id);
		return (await res.json()) as UserPageResponse;
	};
	const usernames = async (path: string) => {
		return (await page(path)).items.map((user) => user.username);
	};
	return { ...app, me, target, isFollowing, page, usernames };
};

describe("PUT /api/users/:userId/follow", () => {
	test("フォローでき、204 を返す。フォロー状態が true になる", async () => {
		await withRollback(async (db) => {
			const { send, me, target, isFollowing } = await setup(db);

			const res = await send("PUT", `/api/users/${target.id}/follow`, me.id);

			expect(res.status).toBe(204);
			expect(await isFollowing(me.id, target.id)).toBe(true);
		});
	});

	test("フォローすると、相手のフォロワー一覧と自分のフォロー一覧に入る", async () => {
		await withRollback(async (db) => {
			const { send, me, target, usernames } = await setup(db);

			await send("PUT", `/api/users/${target.id}/follow`, me.id);

			expect(await usernames(`/api/users/${target.id}/followers`)).toEqual(["me"]);
			expect(await usernames(`/api/users/${me.id}/followees`)).toEqual(["target"]);
		});
	});

	test("すでにフォローしていても 204 で、フォローは 1 つのまま", async () => {
		await withRollback(async (db) => {
			const { send, me, target, usernames } = await setup(db);
			await send("PUT", `/api/users/${target.id}/follow`, me.id);

			const res = await send("PUT", `/api/users/${target.id}/follow`, me.id);

			expect(res.status).toBe(204);
			expect(await usernames(`/api/users/${target.id}/followers`)).toEqual(["me"]);
		});
	});

	test("自分自身はフォローできず、422 を返す", async () => {
		await withRollback(async (db) => {
			const { send, me, isFollowing } = await setup(db);

			const res = await send("PUT", `/api/users/${me.id}/follow`, me.id);

			expect(res.status).toBe(422);
			expect(await res.json()).toEqual({ message: "自分はフォローできません。" });
			expect(await isFollowing(me.id, me.id)).toBe(false);
		});
	});
});

describe("DELETE /api/users/:userId/follow", () => {
	test("フォローを外せて、204 を返す。フォロー状態が false になる", async () => {
		await withRollback(async (db) => {
			const { send, me, target, isFollowing } = await setup(db);
			await send("PUT", `/api/users/${target.id}/follow`, me.id);

			const res = await send("DELETE", `/api/users/${target.id}/follow`, me.id);

			expect(res.status).toBe(204);
			expect(await isFollowing(me.id, target.id)).toBe(false);
		});
	});

	test("フォローしていない相手でも 204", async () => {
		await withRollback(async (db) => {
			const { send, me, target } = await setup(db);

			const res = await send("DELETE", `/api/users/${target.id}/follow`, me.id);

			expect(res.status).toBe(204);
		});
	});

	test("外れるのは自分のフォローだけで、ほかの人の同じ相手へのフォローは残る", async () => {
		await withRollback(async (db) => {
			const { send, me, target, usernames } = await setup(db);
			const other = await createUser(db, "other");
			await send("PUT", `/api/users/${target.id}/follow`, me.id);
			await send("PUT", `/api/users/${target.id}/follow`, other.id);

			await send("DELETE", `/api/users/${target.id}/follow`, me.id);

			expect(await usernames(`/api/users/${target.id}/followers`)).toEqual(["other"]);
		});
	});
});

describe("一覧の並び順", () => {
	test("フォローした順（古い順）に並ぶ", async () => {
		await withRollback(async (db) => {
			const { me, target, usernames } = await setup(db);
			const amy = await createUser(db, "amy");
			const zed = await createUser(db, "zed");
			await follow(db, amy.id, target.id, "2026-01-02T00:00:00Z");
			await follow(db, zed.id, target.id, "2026-01-01T00:00:00Z");
			await follow(db, me.id, amy.id, "2026-01-02T00:00:00Z");
			await follow(db, me.id, zed.id, "2026-01-01T00:00:00Z");

			expect(await usernames(`/api/users/${target.id}/followers`)).toEqual(["zed", "amy"]);
			expect(await usernames(`/api/users/${me.id}/followees`)).toEqual(["zed", "amy"]);
		});
	});

	test("フォローした時刻が同じなら、ユーザー名順に並ぶ", async () => {
		await withRollback(async (db) => {
			const { me, target, usernames } = await setup(db);
			const zed = await createUser(db, "zed");
			const amy = await createUser(db, "amy");
			await follow(db, zed.id, target.id, "2026-01-01T00:00:00Z");
			await follow(db, amy.id, target.id, "2026-01-01T00:00:00Z");
			await follow(db, me.id, zed.id, "2026-01-01T00:00:00Z");
			await follow(db, me.id, amy.id, "2026-01-01T00:00:00Z");

			expect(await usernames(`/api/users/${target.id}/followers`)).toEqual(["amy", "zed"]);
			expect(await usernames(`/api/users/${me.id}/followees`)).toEqual(["amy", "zed"]);
		});
	});

	test("50 人ずつのページで返し、続きはカーソルで取れる。同時刻のフォローもページをまたいで漏れも重なりもない", async () => {
		await withRollback(async (db) => {
			const { me, target, page } = await setup(db);
			const expected: string[] = [];
			for (let i = 0; i < 52; i++) {
				const username = `u_${String(i).padStart(2, "0")}`;
				const user = await createUser(db, username);
				const createdAt = i < 49 ? "2026-01-01T00:00:00Z" : "2026-01-02T00:00:00Z";
				await follow(db, user.id, target.id, createdAt);
				await follow(db, me.id, user.id, createdAt);
				expected.push(username);
			}

			for (const path of [`/api/users/${target.id}/followers`, `/api/users/${me.id}/followees`]) {
				const first = await page(path);
				const second = await page(`${path}?${new URLSearchParams({ cursor: first.nextCursor! })}`);

				expect(first.items).toHaveLength(50);
				expect(second.nextCursor).toBeNull();
				expect([...first.items, ...second.items].map((user) => user.username)).toEqual(expected);
			}
		});
	});

	test("形の正しくないカーソルなら 422", async () => {
		await withRollback(async (db) => {
			const { get, me, target } = await setup(db);

			const res = await get(`/api/users/${target.id}/followers?cursor=not-a-cursor`, me.id);

			expect(res.status).toBe(422);
		});
	});
});

describe("一覧のユーザー", () => {
	test("フォロワー一覧とフォロー一覧のユーザーに、メールアドレスを含めない", async () => {
		await withRollback(async (db) => {
			const { get, me, target } = await setup(db);
			await follow(db, me.id, target.id);

			for (const path of [`/api/users/${target.id}/followers`, `/api/users/${me.id}/followees`]) {
				const [user] = ((await (await get(path, me.id)).json()) as UserPageResponse).items;
				expect(user).not.toHaveProperty("email");
			}
		});
	});
});

describe("一覧のユーザーの、ログイン中のユーザーから見た形", () => {
	test("見る人から見たフォローの関係を返す", async () => {
		await withRollback(async (db) => {
			const { get, me, target } = await setup(db);
			const stranger = await createUser(db, "stranger");
			await follow(db, me.id, target.id);
			await follow(db, target.id, me.id);
			await follow(db, stranger.id, me.id);

			const res = await get(`/api/users/${me.id}/followers`, me.id);
			const followers = ((await res.json()) as UserPageResponse).items;

			expect(
				followers.map(({ username, relation }) => {
					return { username, relation };
				}),
			).toEqual([
				{ username: "stranger", relation: "notFollowing" },
				{ username: "target", relation: "following" },
			]);
		});
	});

	test("フォロー一覧に自分が入っていれば、自分は self", async () => {
		await withRollback(async (db) => {
			const { get, me, target } = await setup(db);
			await follow(db, target.id, me.id);

			const res = await get(`/api/users/${target.id}/followees`, me.id);
			const [user] = ((await res.json()) as UserPageResponse).items;

			expect(user).toMatchObject({ id: me.id, relation: "self" });
		});
	});
});
