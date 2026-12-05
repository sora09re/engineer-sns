import { createMiddleware } from "hono/factory";

import { ForbiddenError, notRegisteredMessage } from "../../application/errors";
import type { UserId } from "../../domain/user";
import type { AccountEnv } from "./require-account";

type LoginUserEnv = {
	Variables: AccountEnv["Variables"] & { loginUserId: UserId };
};

export const requireLoginUser = createMiddleware<LoginUserEnv>(async (c, next) => {
	if (!c.var.loginUser) {
		throw new ForbiddenError({ message: notRegisteredMessage });
	}
	c.set("loginUserId", c.var.loginUser.id);
	await next();
});
