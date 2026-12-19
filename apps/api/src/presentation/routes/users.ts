import { Hono } from "hono";

import type { UseCases } from "../../application/use-cases";
import { userIdParam } from "../middleware/id-param";
import {
	encodeFollowCursor,
	encodeUsernameCursor,
	followPageQuery,
	pageQuery,
	userSearchQuery,
} from "../middleware/query";
import type { AccountEnv } from "../middleware/require-account";
import { requireLoginUser } from "../middleware/require-login-user";
import { toPostPageResponse, toUserPageResponse, toUserViewResponse } from "../responses";

export const usersRoutes = (useCases: UseCases) => {
	return new Hono<AccountEnv>()
		.get("/search", userSearchQuery, async (c) => {
			const { q, cursor } = c.req.valid("query");
			const results = await useCases.searchUsers({ viewerId: c.var.viewerId, keyword: q, cursor });
			return c.json(toUserPageResponse(results, encodeUsernameCursor));
		})
		.get("/:userId", userIdParam, async (c) => {
			const profile = await useCases.getUserProfile({
				viewerId: c.var.viewerId,
				userId: c.req.valid("param").userId,
			});
			return c.json(toUserViewResponse(profile));
		})
		.get("/:userId/posts", userIdParam, pageQuery, async (c) => {
			const posts = await useCases.getUserPosts({
				viewerId: c.var.viewerId,
				userId: c.req.valid("param").userId,
				cursor: c.req.valid("query").cursor,
			});
			return c.json(toPostPageResponse(posts));
		})
		.put("/:userId/follow", requireLoginUser, userIdParam, async (c) => {
			await useCases.followUser({
				loginUserId: c.var.loginUser.id,
				userId: c.req.valid("param").userId,
			});
			return c.body(null, 204);
		})
		.delete("/:userId/follow", requireLoginUser, userIdParam, async (c) => {
			await useCases.unfollowUser({
				loginUserId: c.var.loginUser.id,
				userId: c.req.valid("param").userId,
			});
			return c.body(null, 204);
		})
		.get("/:userId/followers", userIdParam, followPageQuery, async (c) => {
			const followers = await useCases.getFollowers({
				viewerId: c.var.viewerId,
				userId: c.req.valid("param").userId,
				cursor: c.req.valid("query").cursor,
			});
			return c.json(toUserPageResponse(followers, encodeFollowCursor));
		})
		.get("/:userId/followees", userIdParam, followPageQuery, async (c) => {
			const followees = await useCases.getFollowees({
				viewerId: c.var.viewerId,
				userId: c.req.valid("param").userId,
				cursor: c.req.valid("query").cursor,
			});
			return c.json(toUserPageResponse(followees, encodeFollowCursor));
		});
};
