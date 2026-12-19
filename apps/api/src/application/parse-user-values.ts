import { isGitHubAvatarUrl } from "../domain/profile-image";
import { findUserValuesError, type UserValues, type ValidUserValues } from "../domain/user";
import { ApplicationError } from "./errors";
import type { ProfileImageStorage } from "./ports";

const optionalText = (value: string | null) => {
	return value?.trim() || null;
};

export const parseUserValues = (
	storage: ProfileImageStorage,
	values: UserValues,
): ValidUserValues => {
	const error = findUserValuesError(values);
	if (error) {
		throw new ApplicationError("validation", error);
	}
	const normalized: UserValues = {
		name: values.name.trim(),
		username: values.username.trim(),
		email: values.email.trim(),
		bio: optionalText(values.bio),
		location: optionalText(values.location),
		website: optionalText(values.website),
		profileImageUrl: optionalText(values.profileImageUrl),
	};
	const url = normalized.profileImageUrl;
	if (url && !storage.isPublicUrl(url) && !isGitHubAvatarUrl(url)) {
		throw new ApplicationError(
			"validation",
			"プロフィール画像は、アップロードした画像か GitHub のアイコンにしてください。",
		);
	}
	return normalized as ValidUserValues;
};
