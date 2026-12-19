import { describe, expect, test } from "vite-plus/test";

import { parseUserValues } from "../application/parse-user-values";
import type { ProfileImageStorage } from "../application/ports";

const uploadedUrl = "https://storage.example.com/profile_image/me.png";

const storage: ProfileImageStorage = {
	createUploadTarget: async () => ({ uploadUrl: uploadedUrl, publicUrl: uploadedUrl }),
	isPublicUrl: (url) => url === uploadedUrl,
};

const validationError = (message: string) => {
	return expect.objectContaining({ kind: "validation", message });
};

const values = {
	name: "名前",
	username: "me",
	email: "me@example.com",
	bio: "よろしく",
	location: "東京",
	website: "https://example.com",
	profileImageUrl: uploadedUrl,
};

describe("ユーザーの値の検証", () => {
	test("前後の空白を落とし、空の任意項目は null にして返す", () => {
		const parsed = parseUserValues(storage, {
			name: "　名前 ",
			username: " me　",
			email: " me@example.com ",
			bio: "  ",
			location: " 東京 ",
			website: " https://example.com ",
			profileImageUrl: ` ${uploadedUrl} `,
		});

		expect(parsed).toEqual({ ...values, bio: null });
	});

	test("自己紹介は空白を落とす前の長さで数える", () => {
		expect(() => {
			return parseUserValues(storage, { ...values, bio: ` ${"あ".repeat(160)}` });
		}).toThrow(validationError("自己紹介は160文字以内で入力してください。"));
	});

	test("160文字ちょうどの自己紹介は通る", () => {
		const bio = "あ".repeat(160);

		expect(parseUserValues(storage, { ...values, bio }).bio).toBe(bio);
	});

	test("プロフィール画像は空白を落とした URL で確かめる", () => {
		expect(() => {
			return parseUserValues(storage, {
				...values,
				profileImageUrl: " https://example.com/me.png",
			});
		}).toThrow(
			validationError(
				"プロフィール画像は、アップロードした画像か GitHub のアイコンにしてください。",
			),
		);
	});
});
