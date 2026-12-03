import { findUserValuesError, type User, type UserValues } from "../domain/user";
import { assertUsernameAvailable } from "./assert-username-available";
import { alreadyRegisteredMessage, ConflictError, ValidationError } from "./errors";
import type { UserRepository } from "./ports";

export const registerUser = (deps: { users: UserRepository }) => {
	return async (input: { accountId: string; values: UserValues }): Promise<User> => {
		const error = findUserValuesError(input.values);
		if (error) {
			throw new ValidationError(error);
		}
		if (await deps.users.exists(input.accountId)) {
			throw new ConflictError(alreadyRegisteredMessage);
		}
		await assertUsernameAvailable(deps.users, {
			accountId: input.accountId,
			username: input.values.username,
		});
		return deps.users.create({ ...input.values, id: input.accountId });
	};
};
