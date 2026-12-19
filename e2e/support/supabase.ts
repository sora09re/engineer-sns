import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

interface SupabaseEnv {
	url: string;
	anonKey: string;
	serviceRoleKey: string;
}

let cachedEnv: SupabaseEnv | undefined;

const readDotEnv = (path: string): Record<string, string> => {
	try {
		return Object.fromEntries(
			readFileSync(path, "utf8")
				.split("\n")
				.map((line) => line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"]*)"?\s*$/))
				.filter((match) => match !== null)
				.map((match) => [match[1], match[2]]),
		);
	} catch {
		return {};
	}
};

export const SERVICE_ROLE_KEY_ENV = "E2E_SUPABASE_SERVICE_ROLE_KEY";

const readServiceRoleKey = (): string => {
	if (process.env[SERVICE_ROLE_KEY_ENV]) {
		return process.env[SERVICE_ROLE_KEY_ENV];
	}
	const workdir = process.env.E2E_SUPABASE_WORKDIR;
	const output = execFileSync(
		"pnpm",
		["exec", "supabase", "status", "-o", "env", ...(workdir ? ["--workdir", workdir] : [])],
		{ encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 60_000 },
	);
	const key = output.match(/^SERVICE_ROLE_KEY="?([^"\n]+)"?$/m)?.[1];
	if (!key) {
		throw new Error("supabase status から SERVICE_ROLE_KEY を取得できませんでした。");
	}
	return key;
};

export const supabaseEnv = (): SupabaseEnv => {
	if (cachedEnv) {
		return cachedEnv;
	}
	const dotEnv = readDotEnv("apps/web/.env.local");
	const url = process.env.VITE_SUPABASE_URL ?? dotEnv.VITE_SUPABASE_URL;
	const anonKey = process.env.VITE_SUPABASE_ANON_KEY ?? dotEnv.VITE_SUPABASE_ANON_KEY;
	if (!url || !anonKey) {
		throw new Error(
			"apps/web/.env.local に VITE_SUPABASE_URL と VITE_SUPABASE_ANON_KEY を設定してください。",
		);
	}
	const { hostname } = new URL(url);
	if (hostname !== "127.0.0.1" && hostname !== "localhost") {
		throw new Error(`E2E はローカルの Supabase でのみ実行できます（VITE_SUPABASE_URL=${url}）。`);
	}
	cachedEnv = { url, anonKey, serviceRoleKey: readServiceRoleKey() };
	return cachedEnv;
};

export const request = async <T>(
	path: string,
	init: RequestInit & { key?: "anon" | "service" } = {},
) => {
	const env = supabaseEnv();
	const key = init.key === "anon" ? env.anonKey : env.serviceRoleKey;
	const response = await fetch(`${env.url}${path}`, {
		...init,
		headers: {
			apikey: key,
			Authorization: `Bearer ${key}`,
			"Content-Type": "application/json",
			...init.headers,
		},
	});
	const text = await response.text();
	if (!response.ok) {
		throw new Error(`${init.method ?? "GET"} ${path} → ${response.status}: ${text}`);
	}
	return (text ? JSON.parse(text) : undefined) as T;
};

export const TEST_EMAIL_PREFIXES = ["e2e-", "vrt-"] as const;

export interface TestAccount {
	id: string;
	email: string;
	password: string;
}

export const createAccount = async (email: string, id?: string): Promise<TestAccount> => {
	const password = `pw-${crypto.randomUUID()}`;
	const user = await request<{ id: string }>("/auth/v1/admin/users", {
		method: "POST",
		body: JSON.stringify({ id, email, password, email_confirm: true }),
	});
	return { id: user.id, email, password };
};

export interface TestUser extends TestAccount {
	name: string;
	username: string;
}

export interface CreateUserOptions {
	withProfile?: boolean;
	name?: string;
	bio?: string;
}

export const createTestUser = async (
	prefix: string,
	{ withProfile = true, name, bio }: CreateUserOptions = {},
): Promise<TestUser> => {
	const suffix = crypto.randomUUID().slice(0, 8);
	const account = await createAccount(`${prefix}-${suffix}@example.com`);
	const user = {
		...account,
		name: name ?? `${prefix.toUpperCase()} ${suffix}`,
		username: `${prefix}_${suffix}`,
	};
	if (withProfile) {
		await insertRows("users", [
			{
				id: user.id,
				name: user.name,
				username: user.username,
				email: user.email,
				...(bio === undefined ? {} : { bio }),
			},
		]);
	}
	return user;
};

const PROFILE_IMAGE_BUCKET = "profile_image";
const DELETE_CONCURRENCY = 8;

const deleteProfileImages = async (userId: string) => {
	const objects = await request<{ name: string }[]>(
		`/storage/v1/object/list/${PROFILE_IMAGE_BUCKET}`,
		{ method: "POST", body: JSON.stringify({ prefix: userId, limit: 1000 }) },
	);
	if (objects.length === 0) {
		return;
	}
	await request(`/storage/v1/object/${PROFILE_IMAGE_BUCKET}`, {
		method: "DELETE",
		body: JSON.stringify({
			prefixes: objects.map((object) => {
				return `${userId}/${object.name}`;
			}),
		}),
	});
};

export const deleteTestAccounts = async () => {
	const targets: { id: string }[] = [];
	for (let page = 1; ; page++) {
		const { users } = await request<{ users: { id: string; email?: string }[] }>(
			`/auth/v1/admin/users?page=${page}&per_page=1000`,
		);
		targets.push(
			...users.filter((user) => {
				return TEST_EMAIL_PREFIXES.some((prefix) => user.email?.startsWith(prefix));
			}),
		);
		if (users.length < 1000) {
			break;
		}
	}
	const queue = targets.values();
	await Promise.all(
		Array.from({ length: DELETE_CONCURRENCY }, async () => {
			for (const user of queue) {
				await deleteProfileImages(user.id);
			}
		}),
	);
	for (const user of targets) {
		await request(`/auth/v1/admin/users/${user.id}`, { method: "DELETE" });
	}
};

export const insertRows = async (table: string, rows: Record<string, unknown>[]) => {
	await request(`/rest/v1/${table}`, {
		method: "POST",
		headers: { Prefer: "return=minimal" },
		body: JSON.stringify(rows),
	});
};

export interface Session {
	access_token: string;
	refresh_token: string;
	expires_at: number;
	user: { id: string };
}

export const signInWithPassword = async (account: TestAccount) => {
	return request<Session>("/auth/v1/token?grant_type=password", {
		method: "POST",
		key: "anon",
		body: JSON.stringify({ email: account.email, password: account.password }),
	});
};

export const sessionStorageKey = () => {
	return `sb-${new URL(supabaseEnv().url).hostname.split(".")[0]}-auth-token`;
};
