import { isGitHubAvatarUrl } from "../domain/profile-image";
import { ValidationError } from "./errors";
import type { ProfileImageStorage } from "./ports";

export const assertProfileImageUrlAllowed = (
	storage: ProfileImageStorage,
	url: string | null | undefined,
) => {
	if (url && !storage.isPublicUrl(url) && !isGitHubAvatarUrl(url)) {
		throw new ValidationError(
			"プロフィール画像は、アップロードした画像か GitHub のアイコンにしてください。",
		);
	}
};
