import { type JWTVerifyGetKey, jwtVerify } from "jose";
import { z } from "zod";

import type { AccessTokenVerifier } from "../../application/ports";
import type { AccountId } from "../../domain/account";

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
		return accountId.success ? { accountId: accountId.data as AccountId } : null;
	};
};
