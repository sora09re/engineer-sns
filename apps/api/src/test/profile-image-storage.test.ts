import { describe, expect, test } from "vite-plus/test";

import { createProfileImageStorage } from "../infrastructure/storage/profile-image-storage";
import { storageConfig } from "./storage";

const prefix = "https://project.supabase.co/storage/v1/object/public/profile_image/";

describe("プロフィール画像の Storage", () => {
	test.each(["https://project.supabase.co", "https://project.supabase.co/"])(
		"URL の末尾に / があってもなくても、アップロード先の公開 URL を受け付ける（%s）",
		(url) => {
			const storage = createProfileImageStorage({ url, secretKey: "key" });

			expect(storage.isPublicUrl(`${prefix}account/image.png`)).toBe(true);
		},
	);

	test.each([
		prefix,
		`${prefix}account/`,
		`${prefix}?image.png`,
		`${prefix}#image.png`,
		`${prefix}account/image.png?download`,
		`${prefix}../other_bucket/image.png`,
		"https://project.supabase.co/storage/v1/object/public/other_bucket/image.png",
		"https://other.supabase.co/storage/v1/object/public/profile_image/account/image.png",
		"not a url",
	])("バケットの中のオブジェクトを指さない URL は断る（%s）", (value) => {
		const storage = createProfileImageStorage({
			url: "https://project.supabase.co",
			secretKey: "key",
		});

		expect(storage.isPublicUrl(value)).toBe(false);
	});

	test("URL の末尾に / があっても、アップロード先の URL に // が入らない", async () => {
		const storage = createProfileImageStorage({ ...storageConfig, url: `${storageConfig.url}/` });

		const target = await storage.createUploadTarget("account/image.png");

		expect(new URL(target.uploadUrl).pathname).toMatch(
			/^\/storage\/v1\/object\/upload\/sign\/profile_image\/account\/image\.png$/,
		);
		expect(storage.isPublicUrl(target.publicUrl)).toBe(true);
	});
});
