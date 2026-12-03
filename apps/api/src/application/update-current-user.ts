import { findUserValuesError, type User, type UserValues } from "../domain/user";
import { assertProfileImageUrlAllowed } from "./assert-profile-image-url-allowed";
import { assertUsernameAvailable } from "./assert-username-available";
import { ValidationError } from "./errors";
import type { ProfileImageStorage, UserRepository } from "./ports";
import { requireLoginUser } from "./guards";

export const updateCurrentUser = (deps: {
	users: UserRepository;
	storage: ProfileImageStorage;
}) => {
	return async (input: { accountId: string; values: Partial<UserValues> }): Promise<User> => {
		await requireLoginUser(deps.users, input.accountId);
		const error = findUserValuesError(input.values);
		if (error) {
			throw new ValidationError(error);
		}
		assertProfileImageUrlAllowed(deps.storage, input.values.profileImageUrl);
		if (input.values.username !== undefined) {
			await assertUsernameAvailable(deps.users, {
				accountId: input.accountId,
				username: input.values.username,
			});
		}
		return deps.users.update(input.accountId, input.values);
	};
};
