import { Hono } from "hono";
import { Effect } from "effect";
import { z } from "zod";

import type { UseCases } from "../../application/use-cases";
import { jsonBody } from "../middleware/json-body";
import type { AccountEnv } from "../middleware/require-account";
import { requireLoginUser } from "../middleware/require-login-user";
import { toLoginUserResponse } from "../responses";

const optionalText = z
	.string()
	.trim()
	.nullable()
	.transform((value) => {
		return value || null;
	});

const userValuesSchema = z.object({
	name: z.string().trim(),
	username: z.string().trim(),
	email: z.string().trim(),
	bio: optionalText,
	location: optionalText,
	website: optionalText,
	profileImageUrl: optionalText,
});

const invalidBodyMessage = "入力の形式が正しくありません。";

const userValuesBody = jsonBody(userValuesSchema, invalidBodyMessage);

const profileImageBody = jsonBody(
	z.object({ contentType: z.string(), size: z.number() }),
	invalidBodyMessage,
);

export const meRoutes = (useCases: UseCases) => {
	return new Hono<AccountEnv>()
		.get("/", (c) => {
			const { loginUser } = c.var;
			return c.json(loginUser ? toLoginUserResponse(loginUser) : null);
		})
		.post("/", userValuesBody, async (c) => {
			const user = await Effect.runPromise(
				useCases.registerUser({
					accountId: c.var.accountId,
					values: c.req.valid("json"),
				}),
			);
			return c.json(toLoginUserResponse(user), 201);
		})
		.put("/", requireLoginUser, userValuesBody, async (c) => {
			const user = await Effect.runPromise(
				useCases.updateLoginUser({
					loginUserId: c.var.loginUserId,
					values: c.req.valid("json"),
				}),
			);
			return c.json(toLoginUserResponse(user));
		})
		.post("/profile-image", profileImageBody, async (c) => {
			const target = await Effect.runPromise(
				useCases.issueProfileImageUpload({
					accountId: c.var.accountId,
					...c.req.valid("json"),
				}),
			);
			return c.json(target, 201);
		});
};
