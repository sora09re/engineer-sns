import { Hono } from "hono";
import { Effect } from "effect";

import type { UseCases } from "../../application/use-cases";
import { userIdParam } from "../middleware/id-param";
import { pageQuery } from "../middleware/page-query";
import type { AccountEnv } from "../middleware/require-account";
import { requireLoginUser } from "../middleware/require-login-user";
import { toPostPageResponse, toUserViewResponse } from "../responses";

export const usersRoutes = (useCases: UseCases) => {
	return new Hono<AccountEnv>()
		.get("/search", async (c) => {
			const results = await Effect.runPromise(
				useCases.searchUsers({
					viewerId: c.var.viewerId,
					keyword: c.req.query("q") ?? "",
				}),
			);
			return c.json(results.map(toUserViewResponse));
		})
		.get("/:userId", userIdParam, async (c) => {
			const profile = await Effect.runPromise(
				useCases.getUserProfile({
					viewerId: c.var.viewerId,
					userId: c.req.valid("param").userId,
				}),
			);
			return c.json(toUserViewResponse(profile));
		})
		.get("/:userId/posts", userIdParam, pageQuery, async (c) => {
			const posts = await Effect.runPromise(
				useCases.getUserPosts({
					viewerId: c.var.viewerId,
					userId: c.req.valid("param").userId,
					cursor: c.req.valid("query").cursor ?? null,
				}),
			);
			return c.json(toPostPageResponse(posts));
		})
		.put("/:userId/follow", requireLoginUser, userIdParam, async (c) => {
			await Effect.runPromise(
				useCases.followUser({
					loginUserId: c.var.loginUserId,
					userId: c.req.valid("param").userId,
				}),
			);
			return c.body(null, 204);
		})
		.delete("/:userId/follow", requireLoginUser, userIdParam, async (c) => {
			await Effect.runPromise(
				useCases.unfollowUser({
					loginUserId: c.var.loginUserId,
					userId: c.req.valid("param").userId,
				}),
			);
			return c.body(null, 204);
		})
		.get("/:userId/followers", userIdParam, async (c) => {
			const followers = await Effect.runPromise(
				useCases.getFollowers({
					viewerId: c.var.viewerId,
					userId: c.req.valid("param").userId,
				}),
			);
			return c.json(followers.map(toUserViewResponse));
		})
		.get("/:userId/followees", userIdParam, async (c) => {
			const followees = await Effect.runPromise(
				useCases.getFollowees({
					viewerId: c.var.viewerId,
					userId: c.req.valid("param").userId,
				}),
			);
			return c.json(followees.map(toUserViewResponse));
		});
};
