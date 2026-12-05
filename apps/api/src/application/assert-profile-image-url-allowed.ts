import { Effect } from "effect";

import { isGitHubAvatarUrl } from "../domain/profile-image";
import { ValidationError } from "./errors";
import type { ProfileImageStorage } from "./ports";

export const assertProfileImageUrlAllowed = (
	storage: ProfileImageStorage,
	url: string | null | undefined,
): Effect.Effect<void, ValidationError> => {
	if (url && !storage.isPublicUrl(url) && !isGitHubAvatarUrl(url)) {
		return Effect.fail(
			new ValidationError({
				message: "プロフィール画像は、アップロードした画像か GitHub のアイコンにしてください。",
			}),
		);
	}
	return Effect.void;
};
