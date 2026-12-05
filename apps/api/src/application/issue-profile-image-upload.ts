import { Effect } from "effect";

import type { AccountId } from "../domain/account";
import { parseProfileImage, profileImageExtension } from "../domain/profile-image";
import { ValidationError } from "./errors";
import type { ProfileImageStorage } from "./ports";

export const issueProfileImageUpload = (deps: { storage: ProfileImageStorage }) => {
	return (input: {
		accountId: AccountId;
		contentType: string;
		size: number;
	}): Effect.Effect<{ uploadUrl: string; publicUrl: string }, ValidationError> => {
		const image = parseProfileImage(input);
		if (!image.ok) {
			return Effect.fail(new ValidationError({ message: image.error }));
		}
		return deps.storage.createUploadTarget(
			`${input.accountId}/${crypto.randomUUID()}.${profileImageExtension(image.contentType)}`,
		);
	};
};
