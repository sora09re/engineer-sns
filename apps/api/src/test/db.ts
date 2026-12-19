import { readEnv } from "../env";
import { connect, type Db } from "../infrastructure/db/client";

const url = readEnv().DATABASE_URL;
const { hostname } = new URL(url);
if (hostname !== "127.0.0.1" && hostname !== "localhost") {
	throw new Error(`API のテストはローカルの DB でのみ実行できます（DATABASE_URL=${url}）。`);
}

export const { db } = connect(url);

class Rollback extends Error {}

export const withRollback = async (body: (tx: Db) => Promise<void>) => {
	try {
		await db.transaction(async (tx) => {
			await body(tx);
			throw new Rollback();
		});
	} catch (error) {
		if (!(error instanceof Rollback)) {
			throw error;
		}
	}
};
