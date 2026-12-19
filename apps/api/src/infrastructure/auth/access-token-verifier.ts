import { errors, type JWTVerifyGetKey, jwtVerify } from "jose";

import type { AccessTokenVerifier } from "../../application/ports";
import { isAccountId } from "../../domain/account";

const rejectedTokenErrors = [
	errors.JWTExpired,
	errors.JWTClaimValidationFailed,
	errors.JWTInvalid,
	errors.JWSInvalid,
	errors.JWSSignatureVerificationFailed,
	errors.JWKSNoMatchingKey,
	errors.JWKSMultipleMatchingKeys,
	errors.JOSEAlgNotAllowed,
	errors.JOSENotSupported,
];

const isRejectedToken = (error: unknown) => {
	return rejectedTokenErrors.some((type) => error instanceof type);
};

export const createAccessTokenVerifier = (
	jwks: JWTVerifyGetKey,
	issuer: string,
): AccessTokenVerifier => {
	return async (token) => {
		const payload = await jwtVerify(token, jwks, { issuer, audience: "authenticated" }).then(
			(result) => result.payload,
			(error: unknown) => {
				if (isRejectedToken(error)) {
					return null;
				}
				throw error;
			},
		);
		const accountId = payload?.sub;
		return isAccountId(accountId) ? { accountId } : null;
	};
};
