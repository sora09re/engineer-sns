import { ConflictError, usernameTakenMessage } from "./errors";
import type { UserRepository } from "./ports";

export const assertUsernameAvailable = async (
	users: UserRepository,
	input: { accountId: string; username: string },
) => {
	const ownerId = await users.findIdByUsername(input.username);
	if (ownerId && ownerId !== input.accountId) {
		throw new ConflictError(usernameTakenMessage);
	}
};
