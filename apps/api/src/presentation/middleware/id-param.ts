import { validator } from "hono/validator";

import { isPostId } from "../../domain/post";
import { isUserId } from "../../domain/user";

const NONEXISTENT_ID = "00000000-0000-0000-0000-000000000000";

const idOrNonexistent = <Id extends string>(isId: (value: unknown) => value is Id) => {
	const nonexistent = NONEXISTENT_ID;
	if (!isId(nonexistent)) {
		throw new Error(`${NONEXISTENT_ID} が ID の形式に合いません。`);
	}
	return (value: unknown): Id => {
		return isId(value) ? value : nonexistent;
	};
};

const postId = idOrNonexistent(isPostId);

const userId = idOrNonexistent(isUserId);

export const postIdParam = validator("param", (params) => {
	return { postId: postId(params.postId) };
});

export const userIdParam = validator("param", (params) => {
	return { userId: userId(params.userId) };
});
