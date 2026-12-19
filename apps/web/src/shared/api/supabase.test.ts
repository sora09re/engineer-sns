import { afterEach, describe, expect, it, vi } from "vite-plus/test";

vi.unmock("@/shared/api/supabase");

afterEach(() => {
	vi.unstubAllEnvs();
	vi.resetModules();
});

const load = () => import("./supabase");

describe("supabase", () => {
	it("URL がなければ、足りない環境変数の名前を挙げて止まる", async () => {
		vi.stubEnv("VITE_SUPABASE_URL", "");
		vi.stubEnv("VITE_SUPABASE_ANON_KEY", "anon");

		await expect(load()).rejects.toThrow("VITE_SUPABASE_URL");
	});

	it("匿名キーがなければ、足りない環境変数の名前を挙げて止まる", async () => {
		vi.stubEnv("VITE_SUPABASE_URL", "http://127.0.0.1:54321");
		vi.stubEnv("VITE_SUPABASE_ANON_KEY", "");

		await expect(load()).rejects.toThrow("VITE_SUPABASE_ANON_KEY");
	});

	it("両方そろえばクライアントを作る", async () => {
		vi.stubEnv("VITE_SUPABASE_URL", "http://127.0.0.1:54321");
		vi.stubEnv("VITE_SUPABASE_ANON_KEY", "anon");

		const { supabase } = await load();

		expect(supabase.auth).toBeDefined();
	});
});
