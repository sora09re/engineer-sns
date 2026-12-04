import { Hono } from "hono";
import { z } from "zod";

import type { HttpAppDeps } from "../http-app";
import { jsonBody } from "../middleware/json-body";
import { requireAccount } from "../middleware/require-account";
import { requireLoginUser } from "../middleware/require-login-user";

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

const registerBody = jsonBody(userValuesSchema, invalidBodyMessage);

const updateBody = jsonBody(userValuesSchema.partial(), invalidBodyMessage);

const profileImageBody = jsonBody(
	z.object({ contentType: z.string(), size: z.number() }),
	invalidBodyMessage,
);

export const meRoutes = ({ verifyAccessToken, useCases }: HttpAppDeps) => {
	const loginUser = requireLoginUser(useCases.getCurrentUser);
	return new Hono()
		.use(requireAccount(verifyAccessToken))
		.get("/", async (c) => {
			const user = await useCases.getCurrentUser(c.var.accountId);
			return c.json(user);
		})
		.post("/", registerBody, async (c) => {
			const user = await useCases.registerUser({
				accountId: c.var.accountId,
				values: c.req.valid("json"),
			});
			return c.json(user, 201);
		})
		.patch("/", updateBody, loginUser, async (c) => {
			const user = await useCases.updateCurrentUser({
				accountId: c.var.accountId,
				values: c.req.valid("json"),
			});
			return c.json(user);
		})
		.post("/profile-image", profileImageBody, async (c) => {
			const target = await useCases.issueProfileImageUpload({
				accountId: c.var.accountId,
				...c.req.valid("json"),
			});
			return c.json(target, 201);
		});
};
