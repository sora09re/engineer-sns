import type { UserViewResponse } from "./app";
import { describe, expect, test } from "vite-plus/test";

import { setupApp, uniqueWord } from "./app";
import { withRollback } from "./db";
import { createUser, follow, updateProfile } from "./fixtures";

const search = (q: string) => {
	return `/api/users/search?${new URLSearchParams({ q })}`;
};

const usernamesOf = async (res: Response) => {
	return ((await res.json()) as UserViewResponse[]).map((user) => user.username);
};

describe("GET /api/users/search", () => {
	test("名前・ユーザーネーム・自己紹介のどれかにキーワードを含むユーザーを返す。大文字と小文字は区別しない", async () => {
		await withRollback(async (db) => {
			const { get } = await setupApp(db);
			const me = await createUser(db, "me");
			const word = uniqueWord();
			const byName = await createUser(db, "by_name");
			const byBio = await createUser(db, "by_bio");
			await createUser(db, `${word}_user`);
			await createUser(db, "nobody");
			await updateProfile(db, byName, { name: `${word.toUpperCase()} さん` });
			await updateProfile(db, byBio, { bio: `${word} が好き` });

			const res = await get(search(word.toUpperCase()), me.id);

			expect(res.status).toBe(200);
			expect((await usernamesOf(res)).sort()).toEqual(["by_bio", "by_name", `${word}_user`].sort());
		});
	});

	test("ユーザーネーム順に並べる", async () => {
		await withRollback(async (db) => {
			const { get } = await setupApp(db);
			const me = await createUser(db, "me");
			const word = uniqueWord();
			await createUser(db, `${word}_c`);
			await createUser(db, `${word}_a`);
			await createUser(db, `${word}_b`);

			const res = await get(search(word), me.id);

			expect(await usernamesOf(res)).toEqual([`${word}_a`, `${word}_b`, `${word}_c`]);
		});
	});

	test("50 件を超えて一致しても、先頭の 50 件まで返す", async () => {
		await withRollback(async (db) => {
			const { get } = await setupApp(db);
			const me = await createUser(db, "me");
			const word = uniqueWord();
			for (let i = 0; i < 51; i++) {
				await createUser(db, `${word}_${String(i).padStart(2, "0")}`);
			}

			const res = await get(search(word), me.id);
			const names = await usernamesOf(res);

			expect(res.status).toBe(200);
			expect(names).toHaveLength(50);
			expect(names.at(0)).toBe(`${word}_00`);
			expect(names.at(-1)).toBe(`${word}_49`);
		});
	});

	test.each(["%", "_"])("%s はワイルドカードではなく文字として扱う", async (symbol) => {
		await withRollback(async (db) => {
			const { get } = await setupApp(db);
			const me = await createUser(db, "me");
			const word = uniqueWord();
			const hit = await createUser(db, "hit");
			const miss = await createUser(db, "miss");
			await updateProfile(db, hit, { bio: `${word}${symbol}end` });
			await updateProfile(db, miss, { bio: `${word}xend` });

			const res = await get(search(`${word}${symbol}end`), me.id);

			expect(await usernamesOf(res)).toEqual(["hit"]);
		});
	});

	test.each(["", "   "])("キーワードが空か空白だけ（%j）なら空", async (q) => {
		await withRollback(async (db) => {
			const { get } = await setupApp(db);
			const me = await createUser(db, "me");

			const res = await get(search(q), me.id);

			expect(res.status).toBe(200);
			expect(await res.json()).toEqual([]);
		});
	});

	test("キーワードを 2 つ送ったら 422", async () => {
		await withRollback(async (db) => {
			const { get } = await setupApp(db);
			const me = await createUser(db, "me");

			const res = await get("/api/users/search?q=a&q=b", me.id);

			expect(res.status).toBe(422);
			expect(await res.json()).toEqual({ message: "検索の指定が正しくありません。" });
		});
	});
});

describe("検索結果のユーザー", () => {
	test("メールアドレスを含めない", async () => {
		await withRollback(async (db) => {
			const { get } = await setupApp(db);
			const me = await createUser(db, "me");
			const word = uniqueWord();
			await createUser(db, `${word}_user`);

			const [user] = (await (await get(search(word), me.id)).json()) as UserViewResponse[];

			expect(user).toMatchObject({ username: `${word}_user` });
			expect(user).not.toHaveProperty("email");
		});
	});

	test("ログイン中のユーザーから見たフォローの関係を返す", async () => {
		await withRollback(async (db) => {
			const { get } = await setupApp(db);
			const word = uniqueWord();
			const me = await createUser(db, `${word}_me`);
			const followee = await createUser(db, `${word}_followee`);
			await createUser(db, `${word}_stranger`);
			await follow(db, me.id, followee.id);

			const users = (await (await get(search(word), me.id)).json()) as UserViewResponse[];

			expect(
				users.map(({ username, relation }) => {
					return { username, relation };
				}),
			).toEqual([
				{ username: `${word}_followee`, relation: "following" },
				{ username: `${word}_me`, relation: "self" },
				{ username: `${word}_stranger`, relation: "notFollowing" },
			]);
		});
	});
});
