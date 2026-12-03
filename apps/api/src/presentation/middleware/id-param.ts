import { validator } from "hono/validator";
import { z } from "zod";

const NONEXISTENT_ID = "00000000-0000-0000-0000-000000000000";

const id = z.guid().catch(NONEXISTENT_ID);

export const postIdParam = validator("param", (params) => {
	return { postId: id.parse(params.postId) };
});

export const userIdParam = validator("param", (params) => {
	return { userId: id.parse(params.userId) };
});
