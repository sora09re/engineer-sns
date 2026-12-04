import { Hono } from "hono";
import { z } from "zod";

import { emptyPostContentMessage } from "../../application/errors";
import type { UseCases } from "../../application/use-cases";
import { postIdParam } from "../middleware/id-param";
import { jsonBody } from "../middleware/json-body";
import type { AccountEnv } from "../middleware/require-account";
import { requireLoginUser } from "../middleware/require-login-user";
import { toPostResponse } from "../responses";

const postBody = jsonBody(z.object({ content: z.string() }), emptyPostContentMessage);

export const postsRoutes = (useCases: UseCases) => {
	return new Hono<AccountEnv>()
		.get("/timeline", async (c) => {
			const timeline = await useCases.getTimeline(c.var.viewerId);
			return c.json(timeline.map(toPostResponse));
		})
		.get("/search", async (c) => {
			const results = await useCases.searchPosts({
				viewerId: c.var.viewerId,
				keyword: c.req.query("q") ?? "",
			});
			return c.json(results.map(toPostResponse));
		})
		.get("/:postId", postIdParam, async (c) => {
			const post = await useCases.getPost({
				viewerId: c.var.viewerId,
				postId: c.req.valid("param").postId,
			});
			return c.json(toPostResponse(post));
		})
		.get("/:postId/comments", postIdParam, async (c) => {
			const comments = await useCases.getComments({
				viewerId: c.var.viewerId,
				postId: c.req.valid("param").postId,
			});
			return c.json(comments.map(toPostResponse));
		})
		.post("/", requireLoginUser, postBody, async (c) => {
			const { content } = c.req.valid("json");
			const post = await useCases.createPost({ loginUserId: c.var.loginUserId, content });
			return c.json(toPostResponse(post), 201);
		})
		.post("/:postId/comments", requireLoginUser, postIdParam, postBody, async (c) => {
			const { content } = c.req.valid("json");
			const comment = await useCases.createPost({
				loginUserId: c.var.loginUserId,
				content,
				parentPostId: c.req.valid("param").postId,
			});
			return c.json(toPostResponse(comment), 201);
		})
		.delete("/:postId", requireLoginUser, postIdParam, async (c) => {
			await useCases.deletePost({
				loginUserId: c.var.loginUserId,
				postId: c.req.valid("param").postId,
			});
			return c.body(null, 204);
		})
		.put("/:postId/like", requireLoginUser, postIdParam, async (c) => {
			await useCases.likePost({
				loginUserId: c.var.loginUserId,
				postId: c.req.valid("param").postId,
			});
			return c.body(null, 204);
		})
		.delete("/:postId/like", requireLoginUser, postIdParam, async (c) => {
			await useCases.unlikePost({
				loginUserId: c.var.loginUserId,
				postId: c.req.valid("param").postId,
			});
			return c.body(null, 204);
		});
};
