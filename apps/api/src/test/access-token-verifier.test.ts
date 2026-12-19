import { errors, type JWTVerifyGetKey } from "jose";
import { afterEach, describe, expect, test, vi } from "vite-plus/test";

import type { UseCases } from "../application/use-cases";
import { createAccessTokenVerifier } from "../infrastructure/auth/access-token-verifier";
import { createHttpApp } from "../presentation/http-app";
import { createTestKeys } from "./auth";

const failingJwks = (error: Error): JWTVerifyGetKey => {
	return () => {
		throw error;
	};
};

const unreachableJwksErrors = [
	["JWKS の取得がタイムアウトした", new errors.JWKSTimeout()],
	["JWKS の形が正しくない", new errors.JWKSInvalid()],
	["JWKS へのネットワークが切れた", new TypeError("fetch failed")],
] as const;

describe("アクセストークンの検証", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	test("正しいトークンならアカウントを返す", async () => {
		const { jwks, issuer, sign } = await createTestKeys();
		const verify = createAccessTokenVerifier(jwks, issuer);
		const accountId = crypto.randomUUID();

		expect(await verify(await sign({ sub: accountId }))).toEqual({ accountId });
	});

	test.each([
		["期限切れ", { expiresIn: "1h ago" }],
		["発行者が違う", { iss: "https://example.com/auth/v1" }],
		["audience が違う", { aud: "anon" }],
	])("%sのトークンなら null", async (_, claims) => {
		const { jwks, issuer, sign } = await createTestKeys();
		const verify = createAccessTokenVerifier(jwks, issuer);

		expect(await verify(await sign({ sub: crypto.randomUUID(), ...claims }))).toBeNull();
	});

	test("ほかの鍵で署名したトークンなら null", async () => {
		const { jwks, issuer } = await createTestKeys();
		const other = await createTestKeys();
		const verify = createAccessTokenVerifier(jwks, issuer);

		expect(await verify(await other.sign({ sub: crypto.randomUUID() }))).toBeNull();
	});

	test("JWT として読めない文字列なら null", async () => {
		const { jwks, issuer } = await createTestKeys();
		const verify = createAccessTokenVerifier(jwks, issuer);

		expect(await verify("not-a-jwt")).toBeNull();
	});

	test("JWKS に合う鍵がなければ null", async () => {
		const { issuer, sign } = await createTestKeys();
		const verify = createAccessTokenVerifier(failingJwks(new errors.JWKSNoMatchingKey()), issuer);

		expect(await verify(await sign({ sub: crypto.randomUUID() }))).toBeNull();
	});

	test.each(unreachableJwksErrors)("%sなら、null にせず投げる", async (_, error) => {
		const { issuer, sign } = await createTestKeys();
		const verify = createAccessTokenVerifier(failingJwks(error), issuer);

		await expect(verify(await sign({ sub: crypto.randomUUID() }))).rejects.toBe(error);
	});

	test.each(unreachableJwksErrors)("%sなら、API は 401 でなく 500 を返す", async (_, error) => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		const { issuer, sign } = await createTestKeys();
		const useCases = { getLoginUser: async () => null } as Partial<UseCases> as UseCases;
		const app = createHttpApp({
			verifyAccessToken: createAccessTokenVerifier(failingJwks(error), issuer),
			useCases,
		});
		const token = await sign({ sub: crypto.randomUUID() });

		const res = await app.request("/api/me", { headers: { Authorization: `Bearer ${token}` } });

		expect(res.status).toBe(500);
		expect(await res.json()).toEqual({ message: "サーバーでエラーが発生しました。" });
		expect(console.error).toHaveBeenCalledWith(error);
	});
});
