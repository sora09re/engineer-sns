import { createMiddleware } from "hono/factory";

import { ForbiddenError, notRegisteredMessage } from "../../application/errors";
import type { UseCases } from "../../application/use-cases";
import type { AuthEnv } from "./require-account";

export const requireLoginUser = (getCurrentUser: UseCases["getCurrentUser"]) => {
	return createMiddleware<AuthEnv>(async (c, next) => {
		if (!(await getCurrentUser(c.var.accountId))) {
			throw new ForbiddenError(notRegisteredMessage);
		}
		await next();
	});
};
