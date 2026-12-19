import { PROFILE_IMAGE_MAX_SIZE, PROFILE_IMAGE_MIME_TYPES } from "@engineer-sns/shared/rules";
import { sql } from "drizzle-orm";
import { describe, expect, test } from "vite-plus/test";

import { setupApp } from "./app";
import { withRollback } from "./db";
import { createAccount } from "./fixtures";
import { deleteUploadedImages } from "./storage";

const MAX_SIZE = 3 * 1024 * 1024;

type UploadTarget = { uploadUrl: string; publicUrl: string };

const png = Uint8Array.from(
	atob(
		"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
	),
	(char) => char.charCodeAt(0),
);

describe("POST /api/me/profile-image", () => {
	test("許可された画像形式なら 201。uploadUrl にアップロードすると publicUrl から取れる", async () => {
		await withRollback(async (db) => {
			const { send } = await setupApp(db);
			const accountId = await createAccount(db, "new@example.com");

			const res = await send("POST", "/api/me/profile-image", accountId, {
				contentType: "image/png",
				size: png.byteLength,
			});

			expect(res.status).toBe(201);
			const target = (await res.json()) as UploadTarget;
			try {
				const upload = await fetch(target.uploadUrl, {
					method: "PUT",
					headers: { "Content-Type": "image/png" },
					body: png,
				});
				expect(upload.ok).toBe(true);
				const image = await fetch(target.publicUrl);
				expect(image.status).toBe(200);
				expect(new Uint8Array(await image.arrayBuffer())).toEqual(png);
			} finally {
				await deleteUploadedImages([target.publicUrl]);
			}
		});
	});

	test("保存先は自分のアカウント ID のフォルダの下で、毎回違う", async () => {
		await withRollback(async (db) => {
			const { send } = await setupApp(db);
			const accountId = await createAccount(db, "new@example.com");
			const body = { contentType: "image/webp", size: 100 };

			const first = (await (
				await send("POST", "/api/me/profile-image", accountId, body)
			).json()) as UploadTarget;
			const second = (await (
				await send("POST", "/api/me/profile-image", accountId, body)
			).json()) as UploadTarget;

			const folder = `/profile_image/${accountId}/`;
			expect(first.publicUrl).toContain(folder);
			expect(first.publicUrl).toMatch(/\.webp$/);
			expect(first.uploadUrl).toContain(folder);
			expect(second.publicUrl).not.toBe(first.publicUrl);
		});
	});

	test.each(["image/svg+xml", "text/plain"])("%s は 422", async (contentType) => {
		await withRollback(async (db) => {
			const { send } = await setupApp(db);
			const accountId = await createAccount(db, "new@example.com");

			const res = await send("POST", "/api/me/profile-image", accountId, {
				contentType: contentType,
				size: 100,
			});

			expect(res.status).toBe(422);
			expect(await res.json()).toEqual({ message: "対応していない画像形式です。" });
		});
	});

	test.each([
		[MAX_SIZE, 201],
		[MAX_SIZE + 1, 422],
	])("サイズは 3MB まで（%i バイトなら %i）", async (size, status) => {
		await withRollback(async (db) => {
			const { send } = await setupApp(db);
			const accountId = await createAccount(db, "new@example.com");

			const res = await send("POST", "/api/me/profile-image", accountId, {
				contentType: "image/jpeg",
				size,
			});

			expect(res.status).toBe(status);
			if (status === 422) {
				expect(await res.json()).toEqual({ message: "画像は3MBまでです。" });
			}
		});
	});

	test.each([
		{ contentType: "image/png" },
		{ contentType: "image/png", size: "100" },
		{ contentType: "image/png", size: -1 },
		{ contentType: "image/png", size: 1.5 },
	])("項目が足りないか型が違えば 422（%j）", async (body) => {
		await withRollback(async (db) => {
			const { send } = await setupApp(db);
			const accountId = await createAccount(db, "new@example.com");

			const res = await send("POST", "/api/me/profile-image", accountId, body);

			expect(res.status).toBe(422);
			expect(await res.json()).toEqual({ message: "入力の形式が正しくありません。" });
		});
	});
});

describe("Storage の profile_image バケット", () => {
	test("サイズの上限と画像形式が、共有している入力のルールと同じ", async () => {
		await withRollback(async (db) => {
			const buckets = await db.execute<{
				file_size_limit: number;
				allowed_mime_types: string[];
			}>(sql`
				select file_size_limit::int as file_size_limit, allowed_mime_types from storage.buckets where id = 'profile_image'
			`);

			expect(
				buckets.map((bucket) => ({
					fileSizeLimit: bucket.file_size_limit,
					mimeTypes: [...bucket.allowed_mime_types].sort(),
				})),
			).toEqual([
				{ fileSizeLimit: PROFILE_IMAGE_MAX_SIZE, mimeTypes: [...PROFILE_IMAGE_MIME_TYPES].sort() },
			]);
		});
	});
});
