import type { UserPageResponse, UserViewResponse } from "./app";
import { describe, expect, test } from "vite-plus/test";

import { setupApp, uniqueWord } from "./app";
import { withRollback } from "./db";
import { createUser, follow } from "./fixtures";

const cases = [
	{ viewer: "ほかのユーザー", followStatus: 204, relation: "notFollowing" },
	{ viewer: "本人", followStatus: 422, relation: "self" },
	{ viewer: "ユーザーのないアカウント", followStatus: 403, relation: null },
] as const;

describe("ユーザーの読み取りの relation がフォローできる関係かどうかは、フォローの API が通るかどうかと一致する", () => {
	test.each(cases)("見る人が$viewer", async ({ viewer, followStatus, relation }) => {
		await withRollback(async (db) => {
			const { get, send } = await setupApp(db);
			const word = uniqueWord();
			const target = await createUser(db, `${word}_target`);
			const hub = await createUser(db, "hub");
			const other = await createUser(db, "other");
			await follow(db, target.id, hub.id);
			await follow(db, hub.id, target.id);
			const accountId = {
				ほかのユーザー: other.id,
				本人: target.id,
				ユーザーのないアカウント: crypto.randomUUID(),
			}[viewer];

			const readers = {
				プロフィール: `/api/users/${target.id}`,
				検索: `/api/users/search?q=${word}`,
				フォロワー一覧: `/api/users/${hub.id}/followers`,
				フォロー一覧: `/api/users/${hub.id}/followees`,
			};
			const relationByReader: Record<string, { status: number; relation: unknown }> = {};
			for (const [name, path] of Object.entries(readers)) {
				const res = await get(path, accountId);
				const body = (await res.json()) as UserViewResponse | UserPageResponse;
				const user = "items" in body ? body.items.find((u) => u.id === target.id) : body;
				relationByReader[name] = { status: res.status, relation: user?.relation };
			}
			const followRes = await send("PUT", `/api/users/${target.id}/follow`, accountId);

			expect(relationByReader).toEqual(
				Object.fromEntries(Object.keys(readers).map((name) => [name, { status: 200, relation }])),
			);
			expect(followRes.status).toBe(followStatus);
		});
	});
});
