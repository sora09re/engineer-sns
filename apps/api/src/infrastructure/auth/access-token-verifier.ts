import { type JWTVerifyGetKey, jwtVerify } from "jose";

import type { AccessTokenVerifier } from "../../application/ports";

export const createAccessTokenVerifier = (
	jwks: JWTVerifyGetKey,
	issuer: string,
): AccessTokenVerifier => {
	return async (token) => {
		const payload = await jwtVerify(token, jwks, { issuer, audience: "authenticated" }).then(
			(result) => result.payload,
			() => null,
		);
		return payload?.sub ? { accountId: payload.sub } : null;
	};
};
