import { Effect } from "effect";

import type { AccountId } from "../domain/account";
import { findUserValuesError, type User, type UserValues } from "../domain/user";
import { assertProfileImageUrlAllowed } from "./assert-profile-image-url-allowed";
import { type ConflictError, ValidationError } from "./errors";
import type { ProfileImageStorage, UserRepository } from "./ports";

export const registerUser = (deps: { users: UserRepository; storage: ProfileImageStorage }) => {
	return (input: {
		accountId: AccountId;
		values: UserValues;
	}): Effect.Effect<User, ValidationError | ConflictError> => {
		return Effect.gen(function* () {
			const error = findUserValuesError(input.values);
			if (error) {
				return yield* new ValidationError({ message: error });
			}
			yield* assertProfileImageUrlAllowed(deps.storage, input.values.profileImageUrl);
			return yield* deps.users.create(input.accountId, input.values);
		});
	};
};
