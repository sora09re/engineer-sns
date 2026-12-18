import { DrizzleQueryError, sql } from "drizzle-orm";
import type { JSONParsed } from "hono/utils/types";
import { PostgresError } from "postgres";

import type { UserProfile, UserView } from "../application/user-view";
import type {
	toLoginUserResponse,
	toPostPageResponse,
	toPostResponse,
	toUserPageResponse,
	toUserViewResponse,
} from "../presentation/responses";
import { createApp } from "../app";
import type { Db } from "../infrastructure/db/client";
import { createTestKeys } from "./auth";
import { storageConfig } from "./storage";

export type PostResponse = JSONParsed<ReturnType<typeof toPostResponse>>;

export type PostPageResponse = JSONParsed<ReturnType<typeof toPostPageResponse>>;

export type UserViewResponse = JSONParsed<ReturnType<typeof toUserViewResponse<UserView>>>;

export type UserPageResponse = JSONParsed<ReturnType<typeof toUserPageResponse<unknown>>>;

export type ProfileResponse = JSONParsed<ReturnType<typeof toUserViewResponse<UserProfile>>>;

export type LoginUserResponse = JSONParsed<ReturnType<typeof toLoginUserResponse>>;

class FailedResponse extends Error {
	constructor(readonly response: Response) {
		super(`${response.status}`);
	}
}

const inFailedTransaction = "25P02";

const isAborted = async (tx: Db) => {
	try {
		await tx.execute(sql`select 1`);
		return false;
	} catch (error) {
		const cause = error instanceof DrizzleQueryError ? error.cause : error;
		if (cause instanceof PostgresError && cause.code === inFailedTransaction) {
			return true;
		}
		throw error;
	}
};

export const setupApp = async (db: Db) => {
	const keys = await createTestKeys();
	const appOn = (on: Db) => {
		return createApp({ db: on, jwks: keys.jwks, issuer: keys.issuer, storage: storageConfig });
	};

	const requestInSavepoint = async (path: string, init: RequestInit) => {
		try {
			return await db.transaction(async (savepoint) => {
				const res = await appOn(savepoint).request(path, init);
				if (await isAborted(savepoint)) {
					throw new FailedResponse(res);
				}
				return res;
			});
		} catch (error) {
			if (error instanceof FailedResponse) {
				return error.response;
			}
			throw error;
		}
	};

	let queue: Promise<unknown> = Promise.resolve();
	const request = (path: string, init: RequestInit) => {
		const res = queue.then(() => requestInSavepoint(path, init));
		queue = res.catch(() => {});
		return res;
	};

	const get = async (path: string, accountId: string) => {
		const token = await keys.sign({ sub: accountId });
		return request(path, { headers: { Authorization: `Bearer ${token}` } });
	};

	const send = async (method: string, path: string, accountId: string, body?: unknown) => {
		const token = await keys.sign({ sub: accountId });
		return request(path, {
			method,
			headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
			body: body === undefined ? undefined : JSON.stringify(body),
		});
	};

	return { app: appOn(db), get, send, ...keys };
};

export const contentsOf = async (res: Response) => {
	const page = (await res.json()) as PostPageResponse;
	return page.items.map((post) => post.content);
};

export const uniqueWord = () => {
	return `kw${crypto.randomUUID().replaceAll("-", "").replace(/[0-9]/g, "")}`;
};

export const routesOf = (app: { routes: { method: string; path: string }[] }) => {
	const keys = new Set(
		app.routes
			.filter((route) => {
				return route.method !== "ALL";
			})
			.map((route) => {
				return `${route.method} ${route.path}`;
			}),
	);
	return [...keys].map((key) => {
		const [method = "", path = ""] = key.split(" ");
		return { method, path };
	});
};

export const fillParams = (path: string, id: string) => {
	return path.replace(/:\w+/g, id);
};
