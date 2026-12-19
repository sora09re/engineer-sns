import { createMiddleware } from "hono/factory";

import { ApplicationError, notRegisteredMessage } from "../../application/errors";
import type { User } from "../../domain/user";
import type { AccountEnv } from "./require-account";

type LoginUserEnv = {
	Variables: AccountEnv["Variables"] & { loginUser: User };
};

export const requireLoginUser = createMiddleware<LoginUserEnv>(async (c, next) => {
	const { loginUser }: AccountEnv["Variables"] = c.var;
	if (!loginUser) {
		throw new ApplicationError("forbidden", notRegisteredMessage);
	}
	await next();
});
