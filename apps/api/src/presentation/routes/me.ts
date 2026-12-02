import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { z } from "zod";

import type { HttpAppDeps } from "../http-app";
import { requireAccount } from "../middleware/require-account";
import { toLoginUserResponse } from "../responses";

const optionalText = z
	.string()
	.trim()
	.nullable()
	.transform((value) => {
		return value || null;
	});

const userValuesSchema = z.object({
	name: z.string(),
	username: z.string(),
	email: z.string(),
	bio: optionalText,
	location: optionalText,
	website: optionalText,
	profile_image_url: optionalText,
});

const invalidBody = () => {
	return new HTTPException(422, { message: "入力の形式が正しくありません。" });
};

const registerBody = zValidator("json", userValuesSchema, (result) => {
	if (!result.success) {
		throw invalidBody();
	}
});

const updateBody = zValidator("json", userValuesSchema.partial(), (result) => {
	if (!result.success) {
		throw invalidBody();
	}
});

const profileImageBody = zValidator(
	"json",
	z.object({ content_type: z.string(), size: z.number() }),
	(result) => {
		if (!result.success) {
			throw invalidBody();
		}
	},
);

export const meRoutes = ({ verifyAccessToken, useCases }: HttpAppDeps) => {
	const auth = requireAccount(verifyAccessToken);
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
		.patch("/", auth, updateBody, async (c) => {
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
