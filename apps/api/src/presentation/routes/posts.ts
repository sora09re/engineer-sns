import { Hono } from "hono";
import { Effect } from "effect";
import { z } from "zod";

import { emptyPostContentMessage } from "../../application/errors";
import type { UseCases } from "../../application/use-cases";
import { postIdParam } from "../middleware/id-param";
import { jsonBody } from "../middleware/json-body";
import { pageQuery, searchPageQuery } from "../middleware/page-query";
import type { AccountEnv } from "../middleware/require-account";
import { requireLoginUser } from "../middleware/require-login-user";
import { toPostPageResponse, toPostResponse } from "../responses";

const postBody = jsonBody(z.object({ content: z.string() }), emptyPostContentMessage);

export const postsRoutes = (useCases: UseCases) => {
	return new Hono<AccountEnv>()
		.get("/timeline", pageQuery, async (c) => {
			const timeline = await Effect.runPromise(
				useCases.getTimeline({
					viewerId: c.var.viewerId,
					cursor: c.req.valid("query").cursor ?? null,
				}),
			);
			return c.json(toPostPageResponse(timeline));
		})
		.get("/search", searchPageQuery, async (c) => {
			const { q, cursor } = c.req.valid("query");
			const results = await Effect.runPromise(
				useCases.searchPosts({
					viewerId: c.var.viewerId,
					keyword: q ?? "",
					cursor: cursor ?? null,
				}),
			);
			return c.json(toPostPageResponse(results));
		})
		.get("/:postId", postIdParam, async (c) => {
			const post = await Effect.runPromise(
				useCases.getPost({
					viewerId: c.var.viewerId,
					postId: c.req.valid("param").postId,
				}),
			);
			return c.json(toPostResponse(post));
		})
		.get("/:postId/comments", postIdParam, pageQuery, async (c) => {
			const comments = await Effect.runPromise(
				useCases.getComments({
					viewerId: c.var.viewerId,
					postId: c.req.valid("param").postId,
					cursor: c.req.valid("query").cursor ?? null,
				}),
			);
			return c.json(toPostPageResponse(comments));
		})
		.post("/", requireLoginUser, postBody, async (c) => {
			const { content } = c.req.valid("json");
			const post = await Effect.runPromise(
				useCases.createPost({ loginUserId: c.var.loginUserId, content }),
			);
			return c.json(toPostResponse(post), 201);
		})
		.post("/:postId/comments", requireLoginUser, postIdParam, postBody, async (c) => {
			const { content } = c.req.valid("json");
			const comment = await Effect.runPromise(
				useCases.createPost({
					loginUserId: c.var.loginUserId,
					content,
					parentPostId: c.req.valid("param").postId,
				}),
			);
			return c.json(toPostResponse(comment), 201);
		})
		.delete("/:postId", requireLoginUser, postIdParam, async (c) => {
			await Effect.runPromise(
				useCases.deletePost({
					loginUserId: c.var.loginUserId,
					postId: c.req.valid("param").postId,
				}),
			);
			return c.body(null, 204);
		})
		.put("/:postId/like", requireLoginUser, postIdParam, async (c) => {
			await Effect.runPromise(
				useCases.likePost({
					loginUserId: c.var.loginUserId,
					postId: c.req.valid("param").postId,
				}),
			);
			return c.body(null, 204);
		})
		.delete("/:postId/like", requireLoginUser, postIdParam, async (c) => {
			await Effect.runPromise(
				useCases.unlikePost({
					loginUserId: c.var.loginUserId,
					postId: c.req.valid("param").postId,
				}),
			);
			return c.body(null, 204);
		});
};
