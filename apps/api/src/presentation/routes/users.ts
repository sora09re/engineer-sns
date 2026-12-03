import { Hono } from "hono";

import type { HttpAppDeps } from "../http-app";
import { requireAccount } from "../middleware/require-account";
import { userIdParam } from "../middleware/id-param";
import { requireLoginUser } from "../middleware/require-login-user";
import { toPostResponse, toProfileResponse, toUserViewResponse } from "../responses";

export const usersRoutes = ({ verifyAccessToken, useCases }: HttpAppDeps) => {
	const auth = requireAccount(verifyAccessToken);
	const loginUser = requireLoginUser(useCases.getCurrentUser);
	return new Hono()
		.get("/search", auth, async (c) => {
			const results = await useCases.searchUsers({
				accountId: c.var.accountId,
				keyword: c.req.query("q") ?? "",
			});
			return c.json(results.map(toUserViewResponse));
		})
		.get("/:userId", auth, userIdParam, async (c) => {
			const profile = await useCases.getUserProfile({
				accountId: c.var.accountId,
				userId: c.req.valid("param").userId,
			});
			return c.json(toProfileResponse(profile));
		})
		.get("/:userId/posts", auth, userIdParam, async (c) => {
			const posts = await useCases.getUserPosts({
				accountId: c.var.accountId,
				userId: c.req.valid("param").userId,
			});
			return c.json(posts.map(toPostResponse));
		})
		.put("/:userId/follow", auth, userIdParam, loginUser, async (c) => {
			await useCases.followUser({
				accountId: c.var.accountId,
				userId: c.req.valid("param").userId,
			});
			return c.body(null, 204);
		})
		.delete("/:userId/follow", auth, userIdParam, async (c) => {
			await useCases.unfollowUser({
				accountId: c.var.accountId,
				userId: c.req.valid("param").userId,
			});
			return c.body(null, 204);
		})
		.get("/:userId/followers", auth, userIdParam, async (c) => {
			const followers = await useCases.getFollowers({
				accountId: c.var.accountId,
				userId: c.req.valid("param").userId,
			});
			return c.json(followers.map(toUserViewResponse));
		})
		.get("/:userId/followees", auth, userIdParam, async (c) => {
			const followees = await useCases.getFollowees({
				accountId: c.var.accountId,
				userId: c.req.valid("param").userId,
			});
			return c.json(followees.map(toUserViewResponse));
		});
};
