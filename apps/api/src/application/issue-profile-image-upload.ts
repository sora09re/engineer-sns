import type { AccountId } from "../domain/account";
import { parseProfileImage, profileImageExtension } from "../domain/profile-image";
import { ValidationError } from "./errors";
import type { ProfileImageStorage } from "./ports";

export const issueProfileImageUpload = (deps: { storage: ProfileImageStorage }) => {
	return async (input: { accountId: AccountId; contentType: string; size: number }) => {
		const image = parseProfileImage(input);
		if (!image.ok) {
			throw new ValidationError(image.error);
		}
		return deps.storage.createUploadTarget(
			`${input.accountId}/${crypto.randomUUID()}.${profileImageExtension(image.contentType)}`,
		);
	};
};
