import type { AppType } from "@engineer-sns/api";
import { hc } from "hono/client";
import { beforeEach } from "vite-plus/test";

export interface ReceivedRequest {
	method: string;
	path: string;
	body?: unknown;
}

const ok = () => {
	return Response.json({}, { status: 200 });
};

export const server = {
	requests: [] as ReceivedRequest[],
	respond: ok as (request: ReceivedRequest) => Response | Promise<Response>,
};

beforeEach(() => {
	server.requests.length = 0;
	server.respond = ok;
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
