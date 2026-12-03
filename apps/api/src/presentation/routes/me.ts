import { Hono } from "hono";
import { z } from "zod";

import type { HttpAppDeps } from "../http-app";
import { jsonBody } from "../middleware/json-body";
import { requireAccount } from "../middleware/require-account";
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
	profile_image_url: optionalText,
});

const invalidBodyMessage = "入力の形式が正しくありません。";

const registerBody = jsonBody(userValuesSchema, invalidBodyMessage);

const updateBody = jsonBody(userValuesSchema.partial(), invalidBodyMessage);

const profileImageBody = jsonBody(
	z.object({ content_type: z.string(), size: z.number() }),
	invalidBodyMessage,
);

export const meRoutes = ({ verifyAccessToken, useCases }: HttpAppDeps) => {
	const auth = requireAccount(verifyAccessToken);
	const loginUser = requireLoginUser(useCases.getCurrentUser);
	return new Hono()
		.get("/", auth, async (c) => {
			const user = await useCases.getCurrentUser(c.var.accountId);
			return c.json(user && toLoginUserResponse(user));
		})
		.post("/", auth, registerBody, async (c) => {
			const { profile_image_url, ...rest } = c.req.valid("json");
			const user = await useCases.registerUser({
				accountId: c.var.accountId,
				values: { ...rest, profileImageUrl: profile_image_url },
			});
			return c.json(toLoginUserResponse(user), 201);
		})
		.patch("/", auth, updateBody, loginUser, async (c) => {
			const { profile_image_url, ...rest } = c.req.valid("json");
			const user = await useCases.updateCurrentUser({
				accountId: c.var.accountId,
				values: { ...rest, profileImageUrl: profile_image_url },
			});
			return c.json(toLoginUserResponse(user));
		})
		.post("/profile-image", auth, profileImageBody, async (c) => {
			const { content_type, size } = c.req.valid("json");
			const target = await useCases.issueProfileImageUpload({
				accountId: c.var.accountId,
				contentType: content_type,
				size,
			});
			return c.json({ upload_url: target.uploadUrl, public_url: target.publicUrl }, 201);
		});
};
