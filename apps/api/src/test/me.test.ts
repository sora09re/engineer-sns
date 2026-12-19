import type { LoginUserResponse } from "./app";
import { sql } from "drizzle-orm";
import { describe, expect, test } from "vite-plus/test";

import type { UserId } from "../domain/user";
import { users } from "../infrastructure/db/schema";
import { setupApp, uniqueWord } from "./app";
import { db, withRollback } from "./db";
import { createAccount, createUser, valuesOf } from "./fixtures";
import { storageConfig } from "./storage";

describe("GET /api/me", () => {
	test("ログイン中のアカウントのユーザーを返す", async () => {
		await withRollback(async (db) => {
			const { get } = await setupApp(db);
			const me = await createUser(db, "me");

			const res = await get("/api/me", me.id);

			expect(res.status).toBe(200);
			expect((await res.json()) as LoginUserResponse).toMatchObject({
				id: me.id,
				name: "me",
				username: "me",
				email: "me@example.com",
			});
		});
	});

	test("ユーザーのないアカウント（新規ユーザー登録の前）なら null", async () => {
		await withRollback(async (db) => {
			const { get } = await setupApp(db);

			const res = await get("/api/me", crypto.randomUUID());

			expect(res.status).toBe(200);
			expect(await res.json()).toBeNull();
		});
	});
});

const newUser = {
	name: "新しい人",
	username: "new_user",
	email: "new@example.com",
	bio: "よろしく",
	location: "東京",
	website: "https://example.com",
	profileImageUrl: "https://avatars.githubusercontent.com/u/1?v=4",
};

const websiteMessage = "ウェブサイトは http:// か https:// で始まる URL を入力してください。";

const profileImageUrlMessage =
	"プロフィール画像は、アップロードした画像か GitHub のアイコンにしてください。";

const storageUrl = `${storageConfig.url}/storage/v1/object`;

describe("POST /api/me", () => {
	test("任意の項目が空なら、どれも null で返る", async () => {
		await withRollback(async (db) => {
			const { send } = await setupApp(db);
			const accountId = await createAccount(db, "new@example.com");
			const empty = { bio: "", location: " ", website: null, profileImageUrl: null };

			const res = await send("POST", "/api/me", accountId, { ...newUser, ...empty });

			expect(res.status).toBe(201);
			expect((await res.json()) as LoginUserResponse).toMatchObject({
				bio: null,
				location: null,
				website: null,
				profileImageUrl: null,
			});
		});
	});

	test("ウェブサイトが http(s) の URL でなければ 422", async () => {
		await withRollback(async (db) => {
			const { get, send } = await setupApp(db);
			const accountId = await createAccount(db, "new@example.com");

			const res = await send("POST", "/api/me", accountId, { ...newUser, website: "example.com" });

			expect(res.status).toBe(422);
			expect(await res.json()).toEqual({ message: websiteMessage });
			expect(await (await get("/api/me", accountId)).json()).toBeNull();
		});
	});

	test("ログイン中のアカウントにユーザーを作って 201 で返す。その後 GET /api/me で取れる", async () => {
		await withRollback(async (db) => {
			const { get, send } = await setupApp(db);
			const accountId = await createAccount(db, "new@example.com");

			const res = await send("POST", "/api/me", accountId, newUser);

			expect(res.status).toBe(201);
			expect((await res.json()) as LoginUserResponse).toMatchObject({ id: accountId, ...newUser });
			const me = await get("/api/me", accountId);
			expect((await me.json()) as LoginUserResponse).toMatchObject({ id: accountId, ...newUser });
		});
	});

	test.each([
		["name", "名前を入力してください。"],
		["username", "ユーザーネームを入力してください。"],
		["email", "メールアドレスを入力してください。"],
	])("%s が空白だけなら 422", async (field, message) => {
		await withRollback(async (db) => {
			const { get, send } = await setupApp(db);
			const accountId = await createAccount(db, "new@example.com");

			const res = await send("POST", "/api/me", accountId, { ...newUser, [field]: "  " });

			expect(res.status).toBe(422);
			expect(await res.json()).toEqual({ message });
			expect(await (await get("/api/me", accountId)).json()).toBeNull();
		});
	});

	test("自己紹介が長すぎれば 422", async () => {
		await withRollback(async (db) => {
			const { get, send } = await setupApp(db);
			const accountId = await createAccount(db, "new@example.com");

			const res = await send("POST", "/api/me", accountId, { ...newUser, bio: "あ".repeat(161) });

			expect(res.status).toBe(422);
			expect(await res.json()).toEqual({ message: "自己紹介は160文字以内で入力してください。" });
			expect(await (await get("/api/me", accountId)).json()).toBeNull();
		});
	});

	test("必須の項目の前後の空白は落として保存する", async () => {
		await withRollback(async (db) => {
			const { get, send } = await setupApp(db);
			const accountId = await createAccount(db, "new@example.com");
			const padded = { name: "　新しい人 ", username: " new_user　", email: " new@example.com " };
			const expected = { name: "新しい人", username: "new_user", email: "new@example.com" };

			const res = await send("POST", "/api/me", accountId, { ...newUser, ...padded });

			expect(res.status).toBe(201);
			expect((await res.json()) as LoginUserResponse).toMatchObject(expected);
			expect((await (await get("/api/me", accountId)).json()) as LoginUserResponse).toMatchObject(
				expected,
			);
		});
	});

	test("前後に空白を足しただけでも、ほかのユーザーのユーザーネームなら 409", async () => {
		await withRollback(async (db) => {
			const { get, send } = await setupApp(db);
			await createUser(db, "taken");
			const accountId = await createAccount(db, "new@example.com");

			const res = await send("POST", "/api/me", accountId, { ...newUser, username: "taken　" });

			expect(res.status).toBe(409);
			expect(await res.json()).toEqual({ message: "このユーザーネームはすでに使われています。" });
			expect(await (await get("/api/me", accountId)).json()).toBeNull();
		});
	});

	test("ユーザーネームがほかのユーザーに使われていれば 409", async () => {
		await withRollback(async (db) => {
			const { get, send } = await setupApp(db);
			await createUser(db, "taken");
			const accountId = await createAccount(db, "new@example.com");

			const res = await send("POST", "/api/me", accountId, { ...newUser, username: "taken" });

			expect(res.status).toBe(409);
			expect(await res.json()).toEqual({ message: "このユーザーネームはすでに使われています。" });
			expect(await (await get("/api/me", accountId)).json()).toBeNull();
		});
	});

	test("新規ユーザー登録が済んだアカウントなら 409。ユーザーは変わらない", async () => {
		await withRollback(async (db) => {
			const { get, send } = await setupApp(db);
			const me = await createUser(db, "me");

			const res = await send("POST", "/api/me", me.id, newUser);

			expect(res.status).toBe(409);
			expect(await res.json()).toEqual({ message: "新規ユーザー登録は済んでいます。" });
			expect((await (await get("/api/me", me.id)).json()) as LoginUserResponse).toMatchObject({
				username: "me",
			});
		});
	});
});

describe("PUT /api/me", () => {
	test("送った値で置き換えて 200 で返す", async () => {
		await withRollback(async (db) => {
			const { get, send } = await setupApp(db);
			const me = await createUser(db, "me");

			const res = await send("PUT", "/api/me", me.id, { ...valuesOf(me), name: "新しい名前" });

			expect(res.status).toBe(200);
			const expected = { id: me.id, name: "新しい名前", username: "me" };
			expect((await res.json()) as LoginUserResponse).toMatchObject(expected);
			expect((await (await get("/api/me", me.id)).json()) as LoginUserResponse).toMatchObject(
				expected,
			);
		});
	});

	test.each([
		["空文字", ""],
		["空白だけ", "  "],
		["null", null],
	])("任意の項目に%sを送ると、その項目は消えて null で返る", async (_, empty) => {
		await withRollback(async (db) => {
			const { get, send } = await setupApp(db);
			const me = await createUser(db, "me");
			const { bio, location, website, profileImageUrl } = newUser;
			await send("PUT", "/api/me", me.id, {
				...valuesOf(me),
				bio,
				location,
				website,
				profileImageUrl,
			});

			const res = await send("PUT", "/api/me", me.id, {
				...valuesOf(me),
				bio: empty,
				location: empty,
				website: empty,
				profileImageUrl: empty,
			});

			expect(res.status).toBe(200);
			const expected = { bio: null, location: null, website: null, profileImageUrl: null };
			expect((await res.json()) as LoginUserResponse).toMatchObject(expected);
			expect((await (await get("/api/me", me.id)).json()) as LoginUserResponse).toMatchObject(
				expected,
			);
		});
	});

	test("必須の項目の前後の空白は落として保存する", async () => {
		await withRollback(async (db) => {
			const { get, send } = await setupApp(db);
			const me = await createUser(db, "me");
			const padded = {
				name: " 新しい名前　",
				username: "　renamed ",
				email: " renamed@example.com ",
			};
			const expected = { name: "新しい名前", username: "renamed", email: "renamed@example.com" };

			const res = await send("PUT", "/api/me", me.id, { ...valuesOf(me), ...padded });

			expect(res.status).toBe(200);
			expect((await res.json()) as LoginUserResponse).toMatchObject(expected);
			expect((await (await get("/api/me", me.id)).json()) as LoginUserResponse).toMatchObject(
				expected,
			);
		});
	});

	test("前後に空白を足しただけでも、ほかのユーザーのユーザーネームへの変更は 409", async () => {
		await withRollback(async (db) => {
			const { send } = await setupApp(db);
			const me = await createUser(db, "me");
			await createUser(db, "taken");

			const res = await send("PUT", "/api/me", me.id, { ...valuesOf(me), username: " taken" });

			expect(res.status).toBe(409);
			expect(await res.json()).toEqual({ message: "このユーザーネームはすでに使われています。" });
		});
	});

	test("任意の項目の前後の空白は落として保存する", async () => {
		await withRollback(async (db) => {
			const { send } = await setupApp(db);
			const me = await createUser(db, "me");

			const res = await send("PUT", "/api/me", me.id, { ...valuesOf(me), location: " 東京 " });

			expect((await res.json()) as LoginUserResponse).toMatchObject({ location: "東京" });
		});
	});

	test.each([
		["name", { name: " " }, "名前を入力してください。"],
		["username", { username: "" }, "ユーザーネームを入力してください。"],
		["email", { email: "" }, "メールアドレスを入力してください。"],
		["bio", { bio: "あ".repeat(161) }, "自己紹介は160文字以内で入力してください。"],
		[
			"空白を含めて長すぎる bio",
			{ bio: ` ${"あ".repeat(160)}` },
			"自己紹介は160文字以内で入力してください。",
		],
		["website", { website: "example.com" }, websiteMessage],
	])("%s がルールに合わなければ 422。ほかの項目も変えない", async (_, values, message) => {
		await withRollback(async (db) => {
			const { get, send } = await setupApp(db);
			const me = await createUser(db, "me");

			const res = await send("PUT", "/api/me", me.id, {
				...valuesOf(me),
				location: "大阪",
				...values,
			});

			expect(res.status).toBe(422);
			expect(await res.json()).toEqual({ message });
			expect((await (await get("/api/me", me.id)).json()) as LoginUserResponse).not.toHaveProperty(
				"location",
				"大阪",
			);
		});
	});

	test("ユーザーネームがほかのユーザーに使われていれば 409", async () => {
		await withRollback(async (db) => {
			const { send } = await setupApp(db);
			const me = await createUser(db, "me");
			await createUser(db, "taken");

			const res = await send("PUT", "/api/me", me.id, { ...valuesOf(me), username: "taken" });

			expect(res.status).toBe(409);
			expect(await res.json()).toEqual({ message: "このユーザーネームはすでに使われています。" });
		});
	});

	test("自分がいま使っているユーザーネームはそのまま送ってよい", async () => {
		await withRollback(async (db) => {
			const { send } = await setupApp(db);
			const me = await createUser(db, "me");

			const res = await send("PUT", "/api/me", me.id, {
				...valuesOf(me),
				username: "me",
				name: "名前",
			});

			expect(res.status).toBe(200);
		});
	});
});

describe.each(["POST", "PUT"])("%s /api/me の本文の形", (method) => {
	test("項目の型が違えば 422", async () => {
		await withRollback(async (db) => {
			const { send } = await setupApp(db);
			const accountId =
				method === "POST"
					? await createAccount(db, "new@example.com")
					: (await createUser(db, "me")).id;

			const res = await send(method, "/api/me", accountId, { ...newUser, bio: 1 });

			expect(res.status).toBe(422);
			expect(await res.json()).toEqual({ message: "入力の形式が正しくありません。" });
		});
	});

	test("項目が欠けていれば 422", async () => {
		await withRollback(async (db) => {
			const { send } = await setupApp(db);
			const accountId =
				method === "POST"
					? await createAccount(db, "new@example.com")
					: (await createUser(db, "me")).id;
			const { bio: _, ...withoutBio } = newUser;

			const res = await send(method, "/api/me", accountId, withoutBio);

			expect(res.status).toBe(422);
			expect(await res.json()).toEqual({ message: "入力の形式が正しくありません。" });
		});
	});
});

describe("プロフィール画像の URL", () => {
	test("POST /api/me/profile-image が返した publicUrl なら保存できる", async () => {
		await withRollback(async (db) => {
			const { send } = await setupApp(db);
			const me = await createUser(db, "me");
			const target = (await (
				await send("POST", "/api/me/profile-image", me.id, { contentType: "image/png", size: 100 })
			).json()) as { publicUrl: string };

			const res = await send("PUT", "/api/me", me.id, {
				...valuesOf(me),
				profileImageUrl: target.publicUrl,
			});

			expect(res.status).toBe(200);
			expect((await res.json()) as LoginUserResponse).toMatchObject({
				profileImageUrl: target.publicUrl,
			});
		});
	});

	test("GitHub のアイコンの URL なら新規ユーザー登録で保存できる", async () => {
		await withRollback(async (db) => {
			const { send } = await setupApp(db);
			const accountId = await createAccount(db, "new@example.com");

			const res = await send("POST", "/api/me", accountId, newUser);

			expect(res.status).toBe(201);
			expect((await res.json()) as LoginUserResponse).toMatchObject({
				profileImageUrl: newUser.profileImageUrl,
			});
		});
	});

	test.each([
		["ほかのサイトの画像", "https://example.com/me.png"],
		["URL でない文字列", "me.png"],
		["javascript: の URL", "javascript:alert(1)"],
		["Storage のほかのバケット", `${storageUrl}/public/other_bucket/me.png`],
		["バケットの外へ戻るパス", `${storageUrl}/public/profile_image/../other_bucket/me.png`],
		["GitHub に似せたホスト", "https://avatars.githubusercontent.com.example.com/u/1"],
	])("%sなら PUT は 422。画像は変わらない", async (_, url) => {
		await withRollback(async (db) => {
			const { get, send } = await setupApp(db);
			const me = await createUser(db, "me");

			const res = await send("PUT", "/api/me", me.id, { ...valuesOf(me), profileImageUrl: url });

			expect(res.status).toBe(422);
			expect(await res.json()).toEqual({ message: profileImageUrlMessage });
			expect((await (await get("/api/me", me.id)).json()) as LoginUserResponse).toMatchObject({
				profileImageUrl: null,
			});
		});
	});

	test("ほかのサイトの画像なら新規ユーザー登録は 422。ユーザーは作られない", async () => {
		await withRollback(async (db) => {
			const { get, send } = await setupApp(db);
			const accountId = await createAccount(db, "new@example.com");

			const res = await send("POST", "/api/me", accountId, {
				...newUser,
				profileImageUrl: "https://example.com/me.png",
			});

			expect(res.status).toBe(422);
			expect(await res.json()).toEqual({ message: profileImageUrlMessage });
			expect(await (await get("/api/me", accountId)).json()).toBeNull();
		});
	});
});

describe("同時に届いたリクエストの衝突", () => {
	const withCommittedAccounts = async (
		body: (input: {
			send: (method: string, accountId: string, body: unknown) => Promise<Response>;
			createAccount: () => Promise<UserId>;
			createUser: () => Promise<typeof users.$inferSelect>;
		}) => Promise<void>,
	) => {
		const { app, sign } = await setupApp(db);
		const accountIds: UserId[] = [];
		const send = async (method: string, accountId: string, body: unknown) => {
			const token = await sign({ sub: accountId });
			return app.request("/api/me", {
				method,
				headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
				body: JSON.stringify(body),
			});
		};
		const account = async () => {
			const id = await createAccount(db, `${uniqueWord()}@example.com`);
			accountIds.push(id);
			return id;
		};
		const user = async () => {
			const id = await account();
			const username = uniqueWord();
			const [created] = await db
				.insert(users)
				.values({ id, email: `${username}@example.com`, name: username, username })
				.returning();
			return created!;
		};
		try {
			await body({ send, createAccount: account, createUser: user });
		} finally {
			if (accountIds.length > 0) {
				await db.execute(sql`delete from auth.users where id in ${accountIds}`);
			}
		}
	};

	const resultsOf = async (requests: Promise<Response>[]) => {
		const responses = await Promise.all(requests);
		const results = await Promise.all(
			responses.map(async (res) => ({ status: res.status, body: await res.json() })),
		);
		return results.sort((a, b) => a.status - b.status);
	};

	test("同じアカウントの新規ユーザー登録が 2 つ同時に届いたら、片方は 409", async () => {
		await withCommittedAccounts(async ({ send, createAccount }) => {
			const accountId = await createAccount();

			const [created, conflict] = await resultsOf([
				send("POST", accountId, { ...newUser, username: uniqueWord() }),
				send("POST", accountId, { ...newUser, username: uniqueWord() }),
			]);

			expect(created?.status).toBe(201);
			expect(conflict).toEqual({
				status: 409,
				body: { message: "新規ユーザー登録は済んでいます。" },
			});
		});
	});

	test("同じユーザーネームの新規ユーザー登録が 2 つ同時に届いたら、片方は 409", async () => {
		await withCommittedAccounts(async ({ send, createAccount }) => {
			const [first, second] = [await createAccount(), await createAccount()];
			const username = uniqueWord();

			const [created, conflict] = await resultsOf([
				send("POST", first, { ...newUser, username }),
				send("POST", second, { ...newUser, username }),
			]);

			expect(created?.status).toBe(201);
			expect(conflict).toEqual({
				status: 409,
				body: { message: "このユーザーネームはすでに使われています。" },
			});
		});
	});

	test("同じユーザーネームへの変更が 2 つ同時に届いたら、片方は 409", async () => {
		await withCommittedAccounts(async ({ send, createUser }) => {
			const [first, second] = [await createUser(), await createUser()];
			const username = uniqueWord();

			const [updated, conflict] = await resultsOf([
				send("PUT", first.id, { ...valuesOf(first), username }),
				send("PUT", second.id, { ...valuesOf(second), username }),
			]);

			expect(updated?.status).toBe(200);
			expect(conflict).toEqual({
				status: 409,
				body: { message: "このユーザーネームはすでに使われています。" },
			});
		});
	});
});
