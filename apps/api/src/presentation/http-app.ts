import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import type { ContentfulStatusCode } from "hono/utils/http-status";

import { ApplicationError, type ApplicationErrorKind } from "../application/errors";
import type { AccessTokenVerifier } from "../application/ports";
import type { UseCases } from "../application/use-cases";
import { requireAccount } from "./middleware/require-account";
import { rejectUnstorableText } from "./middleware/storable-text";
import { meRoutes } from "./routes/me";
import { postsRoutes } from "./routes/posts";
import { usersRoutes } from "./routes/users";

const statuses: Record<ApplicationErrorKind, ContentfulStatusCode> = {
	validation: 422,
	notFound: 404,
	forbidden: 403,
	conflict: 409,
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
			if (error instanceof ApplicationError) {
				return c.json({ message: error.message }, statuses[error.kind]);
			}
			console.error(error);
			return c.json({ message: "サーバーでエラーが発生しました。" }, 500);
		});
};
