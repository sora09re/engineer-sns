import type { UserId } from "../../domain/user";
import { createMiddleware } from "hono/factory";
import { HTTPException } from "hono/http-exception";

import type { AccessTokenVerifier } from "../../application/ports";

export type AuthEnv = { Variables: { accountId: UserId } };

const unauthorized = () => {
	return new HTTPException(401, { message: "ログインしていません。" });
};

export const requireAccount = (verify: AccessTokenVerifier) => {
	return createMiddleware<AuthEnv>(async (c, next) => {
		const token = c.req.header("Authorization")?.match(/^Bearer (.+)$/)?.[1];
		const verified = token ? await verify(token) : null;
		if (!verified) {
			throw unauthorized();
		}
		c.set("accountId", verified.accountId);
		await next();
	});
};
