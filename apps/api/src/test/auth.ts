import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from "jose";

const issuer = "http://127.0.0.1:54321/auth/v1";

export const createTestKeys = async () => {
	const kid = "test-key";
	const { privateKey, publicKey } = await generateKeyPair("ES256");
	const jwk = { ...(await exportJWK(publicKey)), kid, alg: "ES256" };

	const sign = (claims: { sub: string; expiresIn?: string; iss?: string; aud?: string }) => {
		return new SignJWT({ role: "authenticated" })
			.setProtectedHeader({ alg: "ES256", kid })
			.setSubject(claims.sub)
			.setIssuer(claims.iss ?? issuer)
			.setAudience(claims.aud ?? "authenticated")
			.setIssuedAt()
			.setExpirationTime(claims.expiresIn ?? "1h")
			.sign(privateKey);
	};

	return { jwks: createLocalJWKSet({ keys: [jwk] }), issuer, sign };
};
