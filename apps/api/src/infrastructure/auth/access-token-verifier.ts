import { type JWTVerifyGetKey, jwtVerify } from "jose";
import { z } from "zod";

import type { AccessTokenVerifier } from "../../application/ports";
import type { UserId } from "../../domain/user";

export const createAccessTokenVerifier = (
	jwks: JWTVerifyGetKey,
	issuer: string,
): AccessTokenVerifier => {
	return async (token) => {
		const payload = await jwtVerify(token, jwks, { issuer, audience: "authenticated" }).then(
			(result) => result.payload,
			() => null,
		);
		const accountId = z.guid().safeParse(payload?.sub);
		return accountId.success ? { accountId: accountId.data as UserId } : null;
	};
};
