import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { chromium, expect, type Browser, type Page } from "@playwright/test";

import { notification as sharedNotification, postCard } from "../../../../e2e/support/locators.ts";
import {
	createTestUser,
	insertRows,
	request,
	SERVICE_ROLE_KEY_ENV,
	sessionStorageKey,
	signInWithPassword,
	type TestAccount,
} from "../../../../e2e/support/supabase.ts";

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

process.env.VITE_SUPABASE_URL = state.VERIFY_SUPABASE_URL;
process.env.VITE_SUPABASE_ANON_KEY = state.VERIFY_ANON_KEY;
process.env[SERVICE_ROLE_KEY_ENV] = state.VERIFY_SERVICE_ROLE_KEY;

export const createUser = (options?: { withProfile?: boolean; name?: string }) => {
	return createTestUser("verify", options);
};

export const selectRows = async <T = Record<string, unknown>,>(table: string, query: string) => {
	return request<T[]>(`/rest/v1/${table}?${query}`);
};

export const signIn = async (page: Page, user: TestAccount) => {
	const session = await signInWithPassword(user);
	await page.goto("/auth/signin");
	await page.evaluate(([k, v]) => localStorage.setItem(k, v), [
		sessionStorageKey(),
		JSON.stringify(session),
	] as const);
};

export const notification = (page: Page, message: string) =>
	sharedNotification(page, message).last();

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
	const refuseMock = () => {
		throw new Error(
			"検証では応答を差し替えない。外部への通信の遮断だけを run が入れる。前提のデータは insertRows で作る",
		);
	};
	for (const target of [page, context]) {
		Object.assign(target, { route: refuseMock, routeFromHAR: refuseMock });
	}
	const log: string[] = [
		`feature: ${feature}`,
		`commit: ${state.VERIFY_GIT_HEAD}`,
		`web: ${state.VERIFY_WEB_URL}`,
		`slow: ${state.VERIFY_SLOW === "1"}`,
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

export { expect, insertRows, postCard };
