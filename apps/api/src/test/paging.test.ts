import { describe, expect, test } from "vite-plus/test";

import type { Db } from "../infrastructure/db/client";
import { type PostPageResponse, type PostResponse, setupApp, uniqueWord } from "./app";
import { withRollback } from "./db";
import { createPost, createUser, follow } from "./fixtures";

type List = {
	path: string;
	add: (content: string, createdAt?: string) => Promise<PostResponse>;
	addUnlisted: () => Promise<unknown>;
};

const lists: [string, (db: Db) => Promise<List & { viewerId: string }>][] = [
	[
		"タイムライン",
		async (db) => {
			const me = await createUser(db, "me");
			const followee = await createUser(db, "followee");
			const stranger = await createUser(db, "stranger");
			await follow(db, me.id, followee.id);
			return {
				viewerId: me.id,
				path: "/api/posts/timeline",
				add: (content, createdAt) => createPost(db, { userId: followee.id, content, createdAt }),
				addUnlisted: async () => {
					const post = await createPost(db, { userId: stranger.id, content: "知らない人の投稿" });
					await createPost(db, { userId: me.id, content: "コメント", parentPostId: post.id });
				},
			};
		},
	],
	[
		"ユーザーの投稿",
		async (db) => {
			const me = await createUser(db, "me");
			const author = await createUser(db, "author");
			return {
				viewerId: me.id,
				path: `/api/users/${author.id}/posts`,
				add: (content, createdAt) => createPost(db, { userId: author.id, content, createdAt }),
				addUnlisted: () => createPost(db, { userId: me.id, content: "ほかの人の投稿" }),
			};
		},
	],
	[
		"投稿の検索",
		async (db) => {
			const me = await createUser(db, "me");
			const word = uniqueWord();
			return {
				viewerId: me.id,
				path: `/api/posts/search?${new URLSearchParams({ q: word })}`,
				add: (content, createdAt) => {
					return createPost(db, { userId: me.id, content: `${word} ${content}`, createdAt });
				},
				addUnlisted: async () => {
					const post = await createPost(db, { userId: me.id, content: "キーワードのない投稿" });
					await createPost(db, {
						userId: me.id,
						content: `${word} のコメント`,
						parentPostId: post.id,
					});
				},
			};
		},
	],
	[
		"コメント",
		async (db) => {
			const me = await createUser(db, "me");
			const parent = await createPost(db, { userId: me.id, content: "親の投稿" });
			const other = await createPost(db, { userId: me.id, content: "ほかの投稿" });
			return {
				viewerId: me.id,
				path: `/api/posts/${parent.id}/comments`,
				add: (content, createdAt) => {
					return createPost(db, { userId: me.id, content, parentPostId: parent.id, createdAt });
				},
				addUnlisted: () => {
					return createPost(db, {
						userId: me.id,
						content: "ほかへのコメント",
						parentPostId: other.id,
					});
				},
			};
		},
	],
];

const withCursor = (path: string, cursor: string) => {
	return `${path}${path.includes("?") ? "&" : "?"}${new URLSearchParams({ cursor })}`;
};

const byIdDesc = (a: PostResponse, b: PostResponse) => {
	return a.id < b.id ? 1 : -1;
};

const contents = (page: PostPageResponse) => {
	return page.items.map((post) => post.content);
};

describe.each(lists)("%s", (_name, arrange) => {
	test("20 件ずつ返し、次のページで残りを返して終わる。同じ時刻の投稿も抜けず重ならず、一覧の条件は次のページでも保つ", async () => {
		await withRollback(async (db) => {
			const { get } = await setupApp(db);
			const list = await arrange(db);
			const oldest = await list.add("いちばん古い", "2026-01-01T00:00:00Z");
			const sameTime: PostResponse[] = [];
			for (let i = 0; i < 21; i++) {
				sameTime.push(await list.add(`同じ時刻の ${i}`));
			}
			await list.addUnlisted();
			const expected = [...sameTime.sort(byIdDesc), oldest].map((post) => post.content);

			const first = (await (await get(list.path, list.viewerId)).json()) as PostPageResponse;
			const res = await get(withCursor(list.path, first.nextCursor ?? ""), list.viewerId);
			const second = (await res.json()) as PostPageResponse;

			expect(first.items).toHaveLength(20);
			expect(res.status).toBe(200);
			expect(second.nextCursor).toBeNull();
			expect([...contents(first), ...contents(second)]).toEqual(expected);
		});
	});

	test("ちょうど 20 件なら、次のページはない", async () => {
		await withRollback(async (db) => {
			const { get } = await setupApp(db);
			const list = await arrange(db);
			for (let i = 0; i < 20; i++) {
				await list.add(`投稿 ${i}`);
			}

			const page = (await (await get(list.path, list.viewerId)).json()) as PostPageResponse;

			expect(page.items).toHaveLength(20);
			expect(page.nextCursor).toBeNull();
		});
	});
});

describe("ページの指定（cursor）", () => {
	test.each([
		["カーソルの形をしていない", "abc"],
		["空", ""],
		[
			"時刻がマイクロ秒まで書かれていない",
			"2026-01-01T00:00:00.000Z_00000000-0000-0000-0000-000000000000",
		],
		["ない日付", "2026-02-30T00:00:00.000000Z_00000000-0000-0000-0000-000000000000"],
		["ID が UUID でない", "2026-01-01T00:00:00.000000Z_not-a-uuid"],
		["余計な部分がある", "2026-01-01T00:00:00.000000Z_00000000-0000-0000-0000-000000000000_x"],
	])("%s（%j）なら、どの一覧も 422", async (_name, cursor) => {
		await withRollback(async (db) => {
			const { get } = await setupApp(db);
			const me = await createUser(db, "me");
			const paths = [
				"/api/posts/timeline",
				`/api/users/${me.id}/posts`,
				"/api/posts/search?q=word",
				`/api/posts/${crypto.randomUUID()}/comments`,
			];

			const results = await Promise.all(
				paths.map(async (path) => {
					const res = await get(withCursor(path, cursor), me.id);
					return { path, status: res.status, body: await res.json() };
				}),
			);

			expect(results).toEqual(
				paths.map((path) => {
					return { path, status: 422, body: { message: "ページの指定が正しくありません。" } };
				}),
			);
		});
	});
});
