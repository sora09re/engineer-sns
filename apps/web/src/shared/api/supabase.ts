import { createClient } from "@supabase/supabase-js";

const requireEnv = (name: string, value: unknown): string => {
	if (typeof value !== "string" || value === "") {
		throw new Error(
			`環境変数 ${name} が設定されていません。apps/web/.env.local に設定してください。`,
		);
	}
	return value;
};

export const supabase = createClient(
	requireEnv("VITE_SUPABASE_URL", import.meta.env.VITE_SUPABASE_URL),
	requireEnv("VITE_SUPABASE_ANON_KEY", import.meta.env.VITE_SUPABASE_ANON_KEY),
	{
		auth: { flowType: "pkce" },
	},
);
