import { type UserId, findUserValuesError, type User, type UserValues } from "../domain/user";
import { assertProfileImageUrlAllowed } from "./assert-profile-image-url-allowed";
import { ValidationError } from "./errors";
import type { ProfileImageStorage, UserRepository } from "./ports";

export const registerUser = (deps: { users: UserRepository; storage: ProfileImageStorage }) => {
	return async (input: { accountId: UserId; values: UserValues }): Promise<User> => {
		const error = findUserValuesError(input.values);
		if (error) {
			throw new ValidationError(error);
		}
		assertProfileImageUrlAllowed(deps.storage, input.values.profileImageUrl);
		return deps.users.create({ ...input.values, id: input.accountId });
	};
};
