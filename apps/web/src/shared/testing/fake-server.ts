import type { AppType } from "@engineer-sns/api";
import { hc } from "hono/client";
import { beforeEach } from "vite-plus/test";

export interface ReceivedRequest {
	method: string;
	path: string;
	body?: unknown;
}

const unconfigured = (request: ReceivedRequest): never => {
	throw new Error(`server.respond is not set for ${request.method} ${request.path}`);
};

export const server = {
	requests: [] as ReceivedRequest[],
	respond: unconfigured as (request: ReceivedRequest) => Response | Promise<Response>,
};

beforeEach(() => {
	server.requests.length = 0;
	server.respond = unconfigured;
});

const receive = async (request: Request): Promise<ReceivedRequest> => {
	const text = await request.text();
	return {
		method: request.method,
		path: new URL(request.url).pathname,
		...(text === "" ? {} : { body: JSON.parse(text) as unknown }),
	};
};

export const api = hc<AppType>("http://localhost", {
	fetch: async (input: RequestInfo | URL, init?: RequestInit) => {
		const received = await receive(new Request(input, init));
		server.requests.push(received);
		return server.respond(received);
	},
});
