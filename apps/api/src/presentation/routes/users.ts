import { Hono } from "hono";

import type { HttpAppDeps } from "../http-app";
import { requireAccount } from "../middleware/require-account";
import { userIdParam } from "../middleware/id-param";
import { requireLoginUser } from "../middleware/require-login-user";
import { toPostResponse, toProfileResponse, toUserViewResponse } from "../responses";

export const usersRoutes = ({ verifyAccessToken, useCases }: HttpAppDeps) => {
	const loginUser = requireLoginUser(useCases.getCurrentUser);
	return new Hono()
		.use(requireAccount(verifyAccessToken))
		.get("/search", async (c) => {
			const results = await useCases.searchUsers({
				accountId: c.var.accountId,
				keyword: c.req.query("q") ?? "",
			});
			return c.json(results.map(toUserViewResponse));
		})
		.get("/:userId", userIdParam, async (c) => {
			const profile = await useCases.getUserProfile({
				accountId: c.var.accountId,
				userId: c.req.valid("param").userId,
			});
			return c.json(toProfileResponse(profile));
		})
		.get("/:userId/posts", userIdParam, async (c) => {
			const posts = await useCases.getUserPosts({
				accountId: c.var.accountId,
				userId: c.req.valid("param").userId,
			});
			return c.json(posts.map(toPostResponse));
		})
		.put("/:userId/follow", userIdParam, loginUser, async (c) => {
			await useCases.followUser({
				accountId: c.var.accountId,
				userId: c.req.valid("param").userId,
			});
			return c.body(null, 204);
		})
		.delete("/:userId/follow", userIdParam, async (c) => {
			await useCases.unfollowUser({
				accountId: c.var.accountId,
				userId: c.req.valid("param").userId,
			});
			return c.body(null, 204);
		})
		.get("/:userId/followers", userIdParam, async (c) => {
			const followers = await useCases.getFollowers({
				accountId: c.var.accountId,
				userId: c.req.valid("param").userId,
			});
			return c.json(followers.map(toUserViewResponse));
		})
		.get("/:userId/followees", userIdParam, async (c) => {
			const followees = await useCases.getFollowees({
				accountId: c.var.accountId,
				userId: c.req.valid("param").userId,
			});
			return c.json(followees.map(toUserViewResponse));
		});
};
