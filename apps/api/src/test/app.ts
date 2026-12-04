import type { JSONParsed } from "hono/utils/types";

import type { UserProfile } from "../application/get-user-profile";
import type { UserView } from "../application/user-view";
import type {
	toLoginUserResponse,
	toPostPageResponse,
	toPostResponse,
	toUserViewResponse,
} from "../presentation/responses";
import { createApp } from "../app";
import type { Db } from "../infrastructure/db/client";
import { createTestKeys } from "./auth";
import { storageConfig } from "./storage";

export type PostResponse = JSONParsed<ReturnType<typeof toPostResponse>>;

export type PostPageResponse = JSONParsed<ReturnType<typeof toPostPageResponse>>;

export type UserViewResponse = JSONParsed<ReturnType<typeof toUserViewResponse<UserView>>>;

export type ProfileResponse = JSONParsed<ReturnType<typeof toUserViewResponse<UserProfile>>>;

export type LoginUserResponse = JSONParsed<ReturnType<typeof toLoginUserResponse>>;

export const setupApp = async (db: Db) => {
	const keys = await createTestKeys();
	const app = createApp({ db, jwks: keys.jwks, issuer: keys.issuer, storage: storageConfig });

	const get = async (path: string, accountId: string) => {
		const token = await keys.sign({ sub: accountId });
		return app.request(path, { headers: { Authorization: `Bearer ${token}` } });
	};

	const send = async (method: string, path: string, accountId: string, body?: unknown) => {
		const token = await keys.sign({ sub: accountId });
		return app.request(path, {
			method,
			headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
			body: body === undefined ? undefined : JSON.stringify(body),
		});
	};

	return { app, get, send, ...keys };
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
