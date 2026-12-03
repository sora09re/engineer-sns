import type { LoginUserResponse } from "../presentation/responses";
import { describe, expect, test } from "vite-plus/test";

import { setupApp } from "./app";
import { withRollback } from "./db";
import { createAccount, createUser } from "./fixtures";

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
	profile_image_url: "https://avatars.githubusercontent.com/u/1?v=4",
};

const websiteMessage = "ウェブサイトは http:// か https:// で始まる URL を入力してください。";

const profileImageUrlMessage =
	"プロフィール画像は、アップロードした画像か GitHub のアイコンにしてください。";

const storageUrl = `${process.env.SUPABASE_URL}/storage/v1/object`;

describe("POST /api/me", () => {
	test("任意の項目が空なら、どれも null で返る", async () => {
		await withRollback(async (db) => {
			const { send } = await setupApp(db);
			const accountId = await createAccount(db, "new@example.com");
			const empty = { bio: "", location: " ", website: null, profile_image_url: null };

			const res = await send("POST", "/api/me", accountId, { ...newUser, ...empty });

			expect(res.status).toBe(201);
			expect((await res.json()) as LoginUserResponse).toMatchObject({
				bio: null,
				location: null,
				website: null,
				profile_image_url: null,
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

	test.each([
		[160, 201],
		[161, 422],
	])("自己紹介は 160 文字まで（%i 文字なら %i）", async (length, status) => {
		await withRollback(async (db) => {
			const { send } = await setupApp(db);
			const accountId = await createAccount(db, "new@example.com");

			const res = await send("POST", "/api/me", accountId, {
				...newUser,
				bio: "あ".repeat(length),
			});

			expect(res.status).toBe(status);
			if (status === 422) {
				expect(await res.json()).toEqual({ message: "自己紹介は160文字以内で入力してください。" });
			}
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

describe("PATCH /api/me", () => {
	test("送った項目だけを変えて 200 で返す", async () => {
		await withRollback(async (db) => {
			const { get, send } = await setupApp(db);
			const me = await createUser(db, "me");

			const res = await send("PATCH", "/api/me", me.id, { name: "新しい名前" });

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
			const { bio, location, website, profile_image_url } = newUser;
			await send("PATCH", "/api/me", me.id, { bio, location, website, profile_image_url });

			const res = await send("PATCH", "/api/me", me.id, {
				bio: empty,
				location: empty,
				website: empty,
				profile_image_url: empty,
			});

			expect(res.status).toBe(200);
			const expected = { bio: null, location: null, website: null, profile_image_url: null };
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

			const res = await send("PATCH", "/api/me", me.id, padded);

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

			const res = await send("PATCH", "/api/me", me.id, { username: " taken" });

			expect(res.status).toBe(409);
			expect(await res.json()).toEqual({ message: "このユーザーネームはすでに使われています。" });
		});
	});

	test("任意の項目の前後の空白は落として保存する", async () => {
		await withRollback(async (db) => {
			const { send } = await setupApp(db);
			const me = await createUser(db, "me");

			const res = await send("PATCH", "/api/me", me.id, { location: " 東京 " });

			expect((await res.json()) as LoginUserResponse).toMatchObject({ location: "東京" });
		});
	});

	test.each([
		["name", { name: " " }, "名前を入力してください。"],
		["username", { username: "" }, "ユーザーネームを入力してください。"],
		["email", { email: "" }, "メールアドレスを入力してください。"],
		["bio", { bio: "あ".repeat(161) }, "自己紹介は160文字以内で入力してください。"],
		["website", { website: "example.com" }, websiteMessage],
		["website", { website: "javascript:alert(1)" }, websiteMessage],
		["website", { website: "ftp://example.com" }, websiteMessage],
	])("%s がルールに合わなければ 422。ほかの項目も変えない", async (_, values, message) => {
		await withRollback(async (db) => {
			const { get, send } = await setupApp(db);
			const me = await createUser(db, "me");

			const res = await send("PATCH", "/api/me", me.id, { location: "大阪", ...values });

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

			const res = await send("PATCH", "/api/me", me.id, { username: "taken" });

			expect(res.status).toBe(409);
			expect(await res.json()).toEqual({ message: "このユーザーネームはすでに使われています。" });
		});
	});

	test("自分がいま使っているユーザーネームはそのまま送ってよい", async () => {
		await withRollback(async (db) => {
			const { send } = await setupApp(db);
			const me = await createUser(db, "me");

			const res = await send("PATCH", "/api/me", me.id, { username: "me", name: "名前" });

			expect(res.status).toBe(200);
		});
	});

	test("新規ユーザー登録の前なら 403", async () => {
		await withRollback(async (db) => {
			const { send } = await setupApp(db);
			const accountId = await createAccount(db, "new@example.com");

			const res = await send("PATCH", "/api/me", accountId, { name: "名前" });

			expect(res.status).toBe(403);
			expect(await res.json()).toEqual({ message: "新規ユーザー登録が済んでいません。" });
		});
	});
});

describe.each(["POST", "PATCH"])("%s /api/me の本文の形", (method) => {
	test("JSON として読めなければ 400", async () => {
		await withRollback(async (db) => {
			const { app, sign } = await setupApp(db);
			const me = await createUser(db, "me");

			const res = await app.request("/api/me", {
				method,
				headers: {
					Authorization: `Bearer ${await sign({ sub: me.id })}`,
					"Content-Type": "application/json",
				},
				body: "{",
			});

			expect(res.status).toBe(400);
			expect(await res.json()).toEqual({ message: "リクエストの形式が正しくありません。" });
		});
	});

	test("項目の型が違えば 422", async () => {
		await withRollback(async (db) => {
			const { send } = await setupApp(db);
			const accountId = await createAccount(db, "new@example.com");

			const res = await send(method, "/api/me", accountId, { ...newUser, bio: 1 });

			expect(res.status).toBe(422);
			expect(await res.json()).toEqual({ message: "入力の形式が正しくありません。" });
		});
	});
});

describe("プロフィール画像の URL", () => {
	test("POST /api/me/profile-image が返した public_url なら保存できる", async () => {
		await withRollback(async (db) => {
			const { send } = await setupApp(db);
			const me = await createUser(db, "me");
			const target = (await (
				await send("POST", "/api/me/profile-image", me.id, { content_type: "image/png", size: 100 })
			).json()) as { public_url: string };

			const res = await send("PATCH", "/api/me", me.id, { profile_image_url: target.public_url });

			expect(res.status).toBe(200);
			expect((await res.json()) as LoginUserResponse).toMatchObject({
				profile_image_url: target.public_url,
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
				profile_image_url: newUser.profile_image_url,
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
	])("%sなら PATCH は 422。画像は変わらない", async (_, url) => {
		await withRollback(async (db) => {
			const { get, send } = await setupApp(db);
			const me = await createUser(db, "me");

			const res = await send("PATCH", "/api/me", me.id, { profile_image_url: url });

			expect(res.status).toBe(422);
			expect(await res.json()).toEqual({ message: profileImageUrlMessage });
			expect((await (await get("/api/me", me.id)).json()) as LoginUserResponse).toMatchObject({
				profile_image_url: null,
			});
		});
	});

	test("ほかのサイトの画像なら新規ユーザー登録は 422。ユーザーは作られない", async () => {
		await withRollback(async (db) => {
			const { get, send } = await setupApp(db);
			const accountId = await createAccount(db, "new@example.com");

			const res = await send("POST", "/api/me", accountId, {
				...newUser,
				profile_image_url: "https://example.com/me.png",
			});

			expect(res.status).toBe(422);
			expect(await res.json()).toEqual({ message: profileImageUrlMessage });
			expect(await (await get("/api/me", accountId)).json()).toBeNull();
		});
	});
});

describe("同時に届いたリクエストの衝突", () => {
	const resultsOf = async (requests: Promise<Response>[]) => {
		const responses = await Promise.all(requests);
		const results = await Promise.all(
			responses.map(async (res) => ({ status: res.status, body: await res.json() })),
		);
		return results.sort((a, b) => a.status - b.status);
	};

	test("同じアカウントの新規ユーザー登録が 2 つ同時に届いたら、片方は 409", async () => {
		await withRollback(async (db) => {
			const { send } = await setupApp(db);
			const accountId = await createAccount(db, "new@example.com");

			const [created, conflict] = await resultsOf([
				send("POST", "/api/me", accountId, newUser),
				send("POST", "/api/me", accountId, { ...newUser, username: "other_name" }),
			]);

			expect(created?.status).toBe(201);
			expect(conflict).toEqual({
				status: 409,
				body: { message: "新規ユーザー登録は済んでいます。" },
			});
		});
	});

	test("同じユーザーネームの新規ユーザー登録が 2 つ同時に届いたら、片方は 409", async () => {
		await withRollback(async (db) => {
			const { send } = await setupApp(db);
			const first = await createAccount(db, "first@example.com");
			const second = await createAccount(db, "second@example.com");

			const [created, conflict] = await resultsOf([
				send("POST", "/api/me", first, newUser),
				send("POST", "/api/me", second, newUser),
			]);

			expect(created?.status).toBe(201);
			expect(conflict).toEqual({
				status: 409,
				body: { message: "このユーザーネームはすでに使われています。" },
			});
		});
	});

	test("同じユーザーネームへの変更が 2 つ同時に届いたら、片方は 409", async () => {
		await withRollback(async (db) => {
			const { send } = await setupApp(db);
			const first = await createUser(db, "first");
			const second = await createUser(db, "second");

			const [updated, conflict] = await resultsOf([
				send("PATCH", "/api/me", first.id, { username: "wanted" }),
				send("PATCH", "/api/me", second.id, { username: "wanted" }),
			]);

			expect(updated?.status).toBe(200);
			expect(conflict).toEqual({
				status: 409,
				body: { message: "このユーザーネームはすでに使われています。" },
			});
		});
	});
});
