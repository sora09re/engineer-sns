import { Hono } from "hono";
import { z } from "zod";

import type { HttpAppDeps } from "../http-app";
import { jsonBody } from "../middleware/json-body";
import { requireAccount } from "../middleware/require-account";
import { postIdParam } from "../middleware/id-param";
import { requireLoginUser } from "../middleware/require-login-user";
import { toPostResponse } from "../responses";

const postBody = jsonBody(z.object({ content: z.string() }), "本文を入力してください。");

export const postsRoutes = ({ verifyAccessToken, useCases }: HttpAppDeps) => {
	const auth = requireAccount(verifyAccessToken);
	const loginUser = requireLoginUser(useCases.getCurrentUser);
	return new Hono()
		.get("/timeline", auth, async (c) => {
			const timeline = await useCases.getTimeline(c.var.accountId);
			return c.json(timeline.map(toPostResponse));
		})
		.get("/search", auth, async (c) => {
			const results = await useCases.searchPosts({
				accountId: c.var.accountId,
				keyword: c.req.query("q") ?? "",
			});
			return c.json(results.map(toPostResponse));
		})
		.get("/:postId", auth, postIdParam, async (c) => {
			const post = await useCases.getPost({
				accountId: c.var.accountId,
				postId: c.req.valid("param").postId,
			});
			return c.json(toPostResponse(post));
		})
		.get("/:postId/comments", auth, postIdParam, async (c) => {
			const comments = await useCases.getComments({
				accountId: c.var.accountId,
				postId: c.req.valid("param").postId,
			});
			return c.json(comments.map(toPostResponse));
		})
		.post("/", auth, postBody, loginUser, async (c) => {
			const { content } = c.req.valid("json");
			const post = await useCases.createPost({ accountId: c.var.accountId, content });
			return c.json(toPostResponse(post), 201);
		})
		.post("/:postId/comments", auth, postIdParam, postBody, loginUser, async (c) => {
			const { content } = c.req.valid("json");
			const comment = await useCases.createComment({
				accountId: c.var.accountId,
				postId: c.req.valid("param").postId,
				content,
			});
			return c.json(toPostResponse(comment), 201);
		})
		.delete("/:postId", auth, postIdParam, loginUser, async (c) => {
			await useCases.deletePost({
				accountId: c.var.accountId,
				postId: c.req.valid("param").postId,
			});
			return c.body(null, 204);
		})
		.put("/:postId/like", auth, postIdParam, loginUser, async (c) => {
			await useCases.likePost({ accountId: c.var.accountId, postId: c.req.valid("param").postId });
			return c.body(null, 204);
		})
		.delete("/:postId/like", auth, postIdParam, async (c) => {
			await useCases.unlikePost({
				accountId: c.var.accountId,
				postId: c.req.valid("param").postId,
			});
			return c.body(null, 204);
		});
};
