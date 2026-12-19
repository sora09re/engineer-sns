import { AuthError, type Session, type UserMetadata } from "@supabase/supabase-js";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vite-plus/test";

vi.unmock("@/shared/api/supabase");

beforeAll(() => {
	vi.stubEnv("VITE_SUPABASE_URL", "http://127.0.0.1:54321");
	vi.stubEnv("VITE_SUPABASE_ANON_KEY", "anon");
});

afterAll(() => {
	vi.unstubAllEnvs();
});

const load = async () => {
	const { supabase } = await import("@/shared/api");
	const { getSignedInAccount } = await import("./session");
	return { getSession: vi.spyOn(supabase.auth, "getSession"), getSignedInAccount };
};

const sessionWith = (userMetadata: UserMetadata) => {
	const session: Session = {
		access_token: "access",
		refresh_token: "refresh",
		expires_in: 3600,
		token_type: "bearer",
		user: {
			id: "user-1",
			email: "a@example.com",
			aud: "authenticated",
			created_at: "2026-01-01T00:00:00Z",
			app_metadata: {},
			user_metadata: userMetadata,
		},
	};
	return { data: { session }, error: null };
};

afterEach(() => {
	vi.restoreAllMocks();
});

describe("getSignedInAccount", () => {
	it("セッションがなければ null を返す", async () => {
		const { getSession, getSignedInAccount } = await load();
		getSession.mockResolvedValue({ data: { session: null }, error: null });

		await expect(getSignedInAccount()).resolves.toBeNull();
	});

	it("メタデータの文字列から名前とアバターを読む", async () => {
		const { getSession, getSignedInAccount } = await load();
		getSession.mockResolvedValue(
			sessionWith({ avatar_url: "https://example.com/a.png", user_name: "octocat" }),
		);

		await expect(getSignedInAccount()).resolves.toEqual({
			id: "user-1",
			email: "a@example.com",
			avatarUrl: "https://example.com/a.png",
			name: "octocat",
		});
	});

	it("文字列でないメタデータの値は無視し、次の候補を使う", async () => {
		const { getSession, getSignedInAccount } = await load();
		getSession.mockResolvedValue(
			sessionWith({ avatar_url: 42, full_name: true, name: { first: "a" }, user_name: "octocat" }),
		);

		await expect(getSignedInAccount()).resolves.toEqual({
			id: "user-1",
			email: "a@example.com",
			avatarUrl: undefined,
			name: "octocat",
		});
	});

	it("getSession のエラーは投げ直し、未ログインと見なさない", async () => {
		const { getSession, getSignedInAccount } = await load();
		const error = new AuthError("refresh failed");
		getSession.mockResolvedValue({ data: { session: null }, error });

		await expect(getSignedInAccount()).rejects.toBe(error);
	});
});
