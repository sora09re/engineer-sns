import { Effect } from "effect";

import { type UserId, findUserValuesError, type User, type UserValues } from "../domain/user";
import { assertProfileImageUrlAllowed } from "./assert-profile-image-url-allowed";
import { type ConflictError, ValidationError } from "./errors";
import type { ProfileImageStorage, UserRepository } from "./ports";

export const updateLoginUser = (deps: { users: UserRepository; storage: ProfileImageStorage }) => {
	return (input: {
		loginUserId: UserId;
		values: UserValues;
	}): Effect.Effect<User, ValidationError | ConflictError> => {
		return Effect.gen(function* () {
			const error = findUserValuesError(input.values);
			if (error) {
				return yield* new ValidationError({ message: error });
			}
			yield* assertProfileImageUrlAllowed(deps.storage, input.values.profileImageUrl);
			return yield* deps.users.update(input.loginUserId, input.values);
		});
	};
};
