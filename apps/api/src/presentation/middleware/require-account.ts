import { createMiddleware } from "hono/factory";
import { Effect } from "effect";
import { HTTPException } from "hono/http-exception";

import type { AccessTokenVerifier } from "../../application/ports";
import type { UseCases } from "../../application/use-cases";
import type { AccountId } from "../../domain/account";
import type { User, UserId } from "../../domain/user";

export type AccountEnv = {
	Variables: { accountId: AccountId; loginUser: User | null; viewerId: UserId | null };
};

const unauthorized = () => {
	return new HTTPException(401, { message: "ログインしていません。" });
};

export const requireAccount = (deps: {
	verifyAccessToken: AccessTokenVerifier;
	getLoginUser: UseCases["getLoginUser"];
}) => {
	return createMiddleware<AccountEnv>(async (c, next) => {
		const token = c.req.header("Authorization")?.match(/^Bearer (.+)$/)?.[1];
		const verified = token ? await deps.verifyAccessToken(token) : null;
		if (!verified) {
			throw unauthorized();
		}
		const loginUser = await Effect.runPromise(deps.getLoginUser(verified.accountId));
		c.set("accountId", verified.accountId);
		c.set("loginUser", loginUser);
		c.set("viewerId", loginUser?.id ?? null);
		await next();
	});
};
