import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout } from "node:timers/promises";

import { defineService } from "e2e";

import {
	createAccount,
	deleteTestAccounts,
	insertRows,
	sessionStorageKey,
	signInWithPassword,
	type TestAccount,
} from "./supabase";
import { createVrtFixtures } from "./vrt-fixtures";

export interface TestUser extends TestAccount {
	name: string;
	username: string;
}

export const supabase = defineService({
	async *start() {
		await deleteTestAccounts();
		const vrt = await createVrtFixtures();

		yield {
			storageKey: sessionStorageKey(),
			vrt,
			createUser: async ({
				withProfile = true,
				name,
			}: {
				withProfile?: boolean;
				name?: string;
			}) => {
				const suffix = crypto.randomUUID().slice(0, 8);
				const account = await createAccount(`e2e-${suffix}@example.com`);
				const user: TestUser = {
					...account,
					name: name ?? `E2E ${suffix}`,
					username: `e2e_${suffix}`,
				};
				if (withProfile) {
					await insertRows("users", [
						{ id: user.id, name: user.name, username: user.username, email: user.email },
					]);
				}
				return user;
			},
			insertRows,
			session: async (account: TestAccount) => {
				return JSON.stringify(await signInWithPassword(account));
			},
		};
	},
});

export const api = (port: number) => {
	return defineService({
		async *start({ signal }) {
			const url = `http://localhost:${port}`;
			const answers = () => {
				return fetch(`${url}/api/posts/timeline`).then(
					() => true,
					() => false,
				);
			};
			if (await answers()) {
				throw new Error(`ポート ${port} はすでに使われています。`);
			}
			const child = spawn("pnpm", ["--filter", "@engineer-sns/api", "dev"], {
				env: { ...process.env, API_PORT: String(port) },
				stdio: "ignore",
				detached: true,
			});
			const exited = once(child, "exit");
			try {
				while (!(await answers())) {
					if (child.exitCode !== null) {
						throw new Error(`API が起動前に終了しました（exit ${child.exitCode}）。`);
					}
					await setTimeout(200, undefined, { signal });
				}
				yield { url };
			} finally {
				if (child.exitCode === null) {
					process.kill(-child.pid!, "SIGTERM");
					await exited;
				}
			}
		},
	});
};
