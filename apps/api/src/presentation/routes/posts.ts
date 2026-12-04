import { Hono } from "hono";
import { z } from "zod";

import { emptyPostContentMessage } from "../../application/errors";
import type { HttpAppDeps } from "../http-app";
import { jsonBody } from "../middleware/json-body";
import { requireAccount } from "../middleware/require-account";
import { postIdParam } from "../middleware/id-param";
import { requireLoginUser } from "../middleware/require-login-user";
import { toPostResponse } from "../responses";

const postBody = jsonBody(z.object({ content: z.string() }), emptyPostContentMessage);

export const postsRoutes = ({ verifyAccessToken, useCases }: HttpAppDeps) => {
	const loginUser = requireLoginUser(useCases.getCurrentUser);
	return new Hono()
		.use(requireAccount(verifyAccessToken))
		.get("/timeline", async (c) => {
			const timeline = await useCases.getTimeline(c.var.accountId);
			return c.json(timeline.map(toPostResponse));
		})
		.get("/search", async (c) => {
			const results = await useCases.searchPosts({
				accountId: c.var.accountId,
				keyword: c.req.query("q") ?? "",
			});
			return c.json(results.map(toPostResponse));
		})
		.get("/:postId", postIdParam, async (c) => {
			const post = await useCases.getPost({
				accountId: c.var.accountId,
				postId: c.req.valid("param").postId,
			});
			return c.json(toPostResponse(post));
		})
		.get("/:postId/comments", postIdParam, async (c) => {
			const comments = await useCases.getComments({
				accountId: c.var.accountId,
				postId: c.req.valid("param").postId,
			});
			return c.json(comments.map(toPostResponse));
		})
		.post("/", postBody, loginUser, async (c) => {
			const { content } = c.req.valid("json");
			const post = await useCases.createPost({ accountId: c.var.accountId, content });
			return c.json(toPostResponse(post), 201);
		})
		.post("/:postId/comments", postIdParam, postBody, loginUser, async (c) => {
			const { content } = c.req.valid("json");
			const comment = await useCases.createPost({
				accountId: c.var.accountId,
				content,
				parentPostId: c.req.valid("param").postId,
			});
			return c.json(toPostResponse(comment), 201);
		})
		.delete("/:postId", postIdParam, loginUser, async (c) => {
			await useCases.deletePost({
				accountId: c.var.accountId,
				postId: c.req.valid("param").postId,
			});
			return c.body(null, 204);
		})
		.put("/:postId/like", postIdParam, loginUser, async (c) => {
			await useCases.likePost({ accountId: c.var.accountId, postId: c.req.valid("param").postId });
			return c.body(null, 204);
		})
		.delete("/:postId/like", postIdParam, async (c) => {
			await useCases.unlikePost({
				accountId: c.var.accountId,
				postId: c.req.valid("param").postId,
			});
			return c.body(null, 204);
		});
};
