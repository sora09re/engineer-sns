import { isGitHubAvatarUrl } from "../domain/profile-image";
import { findUserValuesError, type UserValues, type ValidUserValues } from "../domain/user";
import { ValidationError } from "./errors";
import type { ProfileImageStorage } from "./ports";

export const parseUserValues = (
	storage: ProfileImageStorage,
	values: UserValues,
): ValidUserValues => {
	const error = findUserValuesError(values);
	if (error) {
		throw new ValidationError(error);
	}
	const url = values.profileImageUrl;
	if (url && !storage.isPublicUrl(url) && !isGitHubAvatarUrl(url)) {
		throw new ValidationError(
			"プロフィール画像は、アップロードした画像か GitHub のアイコンにしてください。",
		);
	}
	return values as ValidUserValues;
};
