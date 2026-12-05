import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";

import {
	ConflictError,
	ForbiddenError,
	NotFoundError,
	ValidationError,
} from "../application/errors";
import type { AccessTokenVerifier } from "../application/ports";
import type { UseCases } from "../application/use-cases";
import { requireAccount } from "./middleware/require-account";
import { rejectUnstorableText } from "./middleware/storable-text";
import { meRoutes } from "./routes/me";
import { postsRoutes } from "./routes/posts";
import { usersRoutes } from "./routes/users";

const statuses = [
	[ValidationError, 422],
	[NotFoundError, 404],
	[ForbiddenError, 403],
	[ConflictError, 409],
] as const;

const statusOf = (error: Error) => {
	return statuses.find(([type]) => error instanceof type)?.[1];
};

export type HttpAppDeps = {
	verifyAccessToken: AccessTokenVerifier;
	useCases: UseCases;
};

export const createHttpApp = (deps: HttpAppDeps) => {
	return new Hono()
		.basePath("/api")
		.use(
			requireAccount({
				verifyAccessToken: deps.verifyAccessToken,
				getLoginUser: deps.useCases.getLoginUser,
			}),
		)
		.use(rejectUnstorableText)
		.route("/posts", postsRoutes(deps.useCases))
		.route("/users", usersRoutes(deps.useCases))
		.route("/me", meRoutes(deps.useCases))
		.onError((error, c) => {
			if (error instanceof HTTPException) {
				const message =
					error.status === 400 ? "リクエストの形式が正しくありません。" : error.message;
				return c.json({ message }, error.status);
			}
			const status = statusOf(error);
			if (status) {
				return c.json({ message: error.message }, status);
			}
			console.error(error);
			return c.json({ message: "サーバーでエラーが発生しました。" }, 500);
		});
};
