import { describe, expect, test } from "vite-plus/test";

import { setupApp } from "./app";
import { withRollback } from "./db";
import { createAccount, createUser, valuesOf } from "./fixtures";

const rejected = { status: 422, body: { message: "使えない文字が含まれています。" } };

const nul = "a\u0000b";
const lone = "a\ud800b";

describe("U+0000 か孤立したサロゲートを含む入力", () => {
	test.each([
		["GET /api/posts/search の q", `/api/posts/search?${new URLSearchParams({ q: nul })}`],
		["GET /api/users/search の q", `/api/users/search?${new URLSearchParams({ q: nul })}`],
		["GET /api/posts/timeline の cursor", `/api/posts/timeline?cursor=${encodeURIComponent(nul)}`],
		["クエリのキー", `/api/posts/timeline?${encodeURIComponent(nul)}=1`],
	])("%s に U+0000 があれば 422", async (_, path) => {
		await withRollback(async (db) => {
			const { get } = await setupApp(db);
			const me = await createUser(db, "me");

			const res = await get(path, me.id);

			expect({ status: res.status, body: await res.json() }).toEqual(rejected);
		});
	});

	describe.each([
		["U+0000", nul],
		["孤立したサロゲート", lone],
	])("%s", (_, text) => {
		test.each(["name", "username", "email", "bio", "location", "website", "profileImageUrl"])(
			"PUT /api/me の %s にあれば 422。ユーザーは変わらない",
			async (field) => {
				await withRollback(async (db) => {
					const { get, send } = await setupApp(db);
					const me = await createUser(db, "me");
					const before = await (await get("/api/me", me.id)).json();

					const res = await send("PUT", "/api/me", me.id, { ...valuesOf(me), [field]: text });

					expect({ status: res.status, body: await res.json() }).toEqual(rejected);
					expect(await (await get("/api/me", me.id)).json()).toEqual(before);
				});
			},
		);

		test("POST /api/me の名前にあれば 422。ユーザーは作られない", async () => {
			await withRollback(async (db) => {
				const { get, send } = await setupApp(db);
				const accountId = await createAccount(db, "new@example.com");

				const res = await send("POST", "/api/me", accountId, {
					name: text,
					username: "new",
					email: "new@example.com",
					bio: null,
					location: null,
					website: null,
					profileImageUrl: null,
				});

				expect({ status: res.status, body: await res.json() }).toEqual(rejected);
				expect(await (await get("/api/me", accountId)).json()).toBeNull();
			});
		});

		test("POST /api/me/profile-image の contentType にあれば 422", async () => {
			await withRollback(async (db) => {
				const { send } = await setupApp(db);
				const me = await createUser(db, "me");

				const res = await send("POST", "/api/me/profile-image", me.id, {
					contentType: `image/png${text}`,
					size: 1,
				});

				expect({ status: res.status, body: await res.json() }).toEqual(rejected);
			});
		});

		test("JSON 本文のキーにあれば 422", async () => {
			await withRollback(async (db) => {
				const { send } = await setupApp(db);
				const me = await createUser(db, "me");

				const res = await send("POST", "/api/posts", me.id, { content: "本文", [text]: 1 });

				expect({ status: res.status, body: await res.json() }).toEqual(rejected);
			});
		});
	});
});
