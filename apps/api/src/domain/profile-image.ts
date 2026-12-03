import { isProfileImageMimeType, type ProfileImageMimeType } from "@engineer-sns/shared/rules";

export { findProfileImageError } from "@engineer-sns/shared/rules";

const EXTENSIONS: Record<ProfileImageMimeType, string> = {
	"image/gif": "gif",
	"image/jpeg": "jpg",
	"image/png": "png",
	"image/webp": "webp",
};

const GITHUB_AVATAR_PREFIX = "https://avatars.githubusercontent.com/";

export const isGitHubAvatarUrl = (value: string): boolean => {
	return URL.canParse(value) && new URL(value).href.startsWith(GITHUB_AVATAR_PREFIX);
};

export const profileImageExtension = (contentType: string): string | null => {
	return isProfileImageMimeType(contentType) ? EXTENSIONS[contentType] : null;
};
