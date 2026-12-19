import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir, open } from "node:fs/promises";
import { setTimeout } from "node:timers/promises";

import { defineService } from "e2e";

import {
	type CreateUserOptions,
	createTestUser,
	deleteTestAccounts,
	insertRows,
	sessionStorageKey,
	signInWithPassword,
	type TestAccount,
} from "./supabase";
import { createVrtFixtures } from "./vrt-fixtures";

const LOG_DIR = ".e2e/logs";

export const supabase = defineService({
	async *start() {
		await deleteTestAccounts();
		try {
			const vrt = await createVrtFixtures();

			yield {
				storageKey: sessionStorageKey(),
				vrt,
				createUser: (options: CreateUserOptions) => {
					return createTestUser("e2e", options);
				},
				insertRows,
				session: async (account: TestAccount) => {
					return JSON.stringify(await signInWithPassword(account));
				},
			};
		} finally {
			await deleteTestAccounts();
		}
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
			await mkdir(LOG_DIR, { recursive: true });
			const log = await open(`${LOG_DIR}/api.log`, "w");
			const child = spawn("pnpm", ["--filter", "@engineer-sns/api", "dev"], {
				env: { ...process.env, API_PORT: String(port) },
				stdio: ["ignore", log.fd, log.fd],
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
				if (child.pid !== undefined && child.exitCode === null) {
					process.kill(-child.pid, "SIGTERM");
					await exited;
				}
				await log.close();
			}
		},
	});
};
