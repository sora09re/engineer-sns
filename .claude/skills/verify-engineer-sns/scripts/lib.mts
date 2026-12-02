import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { chromium, expect, type Browser, type Page } from "@playwright/test";

const ROOT = execFileSync("git", ["rev-parse", "--show-toplevel"], {
	cwd: path.dirname(fileURLToPath(import.meta.url)),
	encoding: "utf8",
}).trim();

const readState = () => {
	const file = path.join(ROOT, ".verify/run/state.env");
	let text: string;
	try {
		text = readFileSync(file, "utf8");
	} catch {
		throw new Error(`${file} がない。先に verify.sh up を実行する`);
	}
	return Object.fromEntries(
		text
			.split("\n")
			.filter((line) => line.includes("="))
			.map((line) => {
				const i = line.indexOf("=");
				return [line.slice(0, i), line.slice(i + 1)];
			}),
	) as Record<string, string>;
};

export const state = readState();

const supabase = async <T,>(
	pathname: string,
	init: RequestInit & { key?: "anon" | "service" } = {},
): Promise<T> => {
	const key = init.key === "anon" ? state.VERIFY_ANON_KEY : state.VERIFY_SERVICE_ROLE_KEY;
	const response = await fetch(`${state.VERIFY_SUPABASE_URL}${pathname}`, {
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
		throw new Error(`${init.method ?? "GET"} ${pathname} → ${response.status}: ${text}`);
	}
	return (text ? JSON.parse(text) : undefined) as T;
};

export interface VerifyUser {
	id: string;
	email: string;
	password: string;
	name: string;
	username: string;
}

export const createUser = async ({
	withProfile = true,
	name,
}: { withProfile?: boolean; name?: string } = {}): Promise<VerifyUser> => {
	const suffix = crypto.randomUUID().slice(0, 8);
	const email = `verify-${suffix}@example.com`;
	const password = `pw-${crypto.randomUUID()}`;
	const { id } = await supabase<{ id: string }>("/auth/v1/admin/users", {
		method: "POST",
		body: JSON.stringify({ email, password, email_confirm: true }),
	});
	const user = {
		id,
		email,
		password,
		name: name ?? `Verify ${suffix}`,
		username: `verify_${suffix}`,
	};
	if (withProfile) {
		await insertRows("users", [{ id, name: user.name, username: user.username, email }]);
	}
	return user;
};

export const insertRows = async (table: string, rows: Record<string, unknown>[]) => {
	await supabase(`/rest/v1/${table}`, {
		method: "POST",
		headers: { Prefer: "return=minimal" },
		body: JSON.stringify(rows),
	});
};

export const selectRows = async <T = Record<string, unknown>,>(table: string, query: string) => {
	return supabase<T[]>(`/rest/v1/${table}?${query}`);
};

export const signIn = async (page: Page, user: VerifyUser) => {
	const session = await supabase("/auth/v1/token?grant_type=password", {
		method: "POST",
		key: "anon",
		body: JSON.stringify({ email: user.email, password: user.password }),
	});
	const storageKey = `sb-${new URL(state.VERIFY_SUPABASE_URL).hostname.split(".")[0]}-auth-token`;
	await page.goto("/auth/signin");
	await page.evaluate(([k, v]) => localStorage.setItem(k, v), [
		storageKey,
		JSON.stringify(session),
	] as const);
};

export const postCard = (page: Page, text: string) =>
	page.getByRole("article").filter({ hasText: text });

export const notification = (page: Page, message: string) =>
	page.getByRole("alert").filter({ hasText: message }).last();

export interface Evidence {
	dir: string;
	step: (label: string) => Promise<void>;
	note: (label: string, data: unknown) => void;
}

export const run = async (
	feature: string,
	body: (ctx: { page: Page; evidence: Evidence; browser: Browser }) => Promise<void>,
	{ colorScheme = "light" }: { colorScheme?: "light" | "dark" } = {},
) => {
	const stamp = new Date().toISOString().replace(/[:.]/g, "-");
	const dir = path.join(ROOT, ".verify/artifacts", `${stamp}-${feature}`);
	mkdirSync(dir, { recursive: true });
	const browser = await chromium.launch({ headless: process.env.VERIFY_HEADED !== "1" });
	const context = await browser.newContext({
		baseURL: state.VERIFY_WEB_URL,
		locale: "ja-JP",
		timezoneId: "Asia/Tokyo",
		viewport: { width: 1280, height: 800 },
		colorScheme,
	});
	await context.tracing.start({ screenshots: true, snapshots: true });
	const page = await context.newPage();
	await page.route(
		(url) => !["localhost", "127.0.0.1"].includes(url.hostname),
		(route) => route.abort(),
	);
	const log: string[] = [
		`feature: ${feature}`,
		`commit: ${state.VERIFY_GIT_HEAD}`,
		`web: ${state.VERIFY_WEB_URL}`,
	];
	const pending: Promise<void>[] = [];
	page.on("console", (msg) => {
		if (msg.type() !== "error") return;
		pending.push(
			Promise.all(msg.args().map((arg) => arg.jsonValue().catch(() => "?")))
				.then((args) => {
					let rest = args.slice(1);
					const text = String(args[0] ?? msg.text()).replace(/%[sdo]/g, () =>
						String(rest.shift() ?? ""),
					);
					log.push(`console.error: ${text} ${rest.map(String).join(" ")}`.trim());
				})
				.catch(() => {
					log.push(`console.error: ${msg.text()}`);
				}),
		);
	});
	page.on("pageerror", (error) => log.push(`pageerror: ${error.message}`));
	let n = 0;
	const evidence: Evidence = {
		dir,
		step: async (label) => {
			n += 1;
			const base = path.join(dir, `${String(n).padStart(2, "0")}-${label}`);
			await page.screenshot({ path: `${base}.png`, fullPage: true });
			writeFileSync(`${base}.aria.yml`, await page.locator("body").ariaSnapshot());
			log.push(`step ${n} ${label}: ${page.url()} title="${await page.title()}"`);
		},
		note: (label, data) => {
			log.push(`note ${label}: ${JSON.stringify(data)}`);
		},
	};
	let failed: unknown;
	try {
		await body({ page, evidence, browser });
		log.push("result: PASS");
	} catch (error) {
		failed = error;
		log.push(`result: FAIL ${error instanceof Error ? error.message : String(error)}`);
		await page.screenshot({ path: path.join(dir, "failure.png"), fullPage: true }).catch(() => {});
	} finally {
		await Promise.all(pending);
		await context.tracing.stop({ path: path.join(dir, "trace.zip") });
		await browser.close();
		writeFileSync(path.join(dir, "log.txt"), `${log.join("\n")}\n`);
		console.log(`evidence: ${dir}`);
	}
	if (failed) {
		process.exitCode = 1;
		console.error(failed);
	}
};

export { expect };
