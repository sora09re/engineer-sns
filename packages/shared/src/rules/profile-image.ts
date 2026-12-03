export const PROFILE_IMAGE_MIME_TYPES = [
	"image/gif",
	"image/jpeg",
	"image/png",
	"image/webp",
] as const;

export type ProfileImageMimeType = (typeof PROFILE_IMAGE_MIME_TYPES)[number];

export const PROFILE_IMAGE_MAX_SIZE = 3 * 1024 * 1024;

export const isProfileImageMimeType = (
	contentType: string,
): contentType is ProfileImageMimeType => {
	return (PROFILE_IMAGE_MIME_TYPES as readonly string[]).includes(contentType);
};

export type ProfileImageParse =
	| { ok: true; contentType: ProfileImageMimeType }
	| { ok: false; error: string };

export const parseProfileImage = (image: {
	contentType: string;
	size: number;
}): ProfileImageParse => {
	if (!isProfileImageMimeType(image.contentType)) {
		return { ok: false, error: "対応していない画像形式です。" };
	}
	if (image.size > PROFILE_IMAGE_MAX_SIZE) {
		return { ok: false, error: `画像は${PROFILE_IMAGE_MAX_SIZE / 1024 / 1024}MBまでです。` };
	}
	return { ok: true, contentType: image.contentType };
};
