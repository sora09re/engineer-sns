import { handle } from "hono/vercel";

import { createAppFromEnv } from "./index";

let app: ReturnType<typeof createAppFromEnv> | undefined;

const handler = (request: Request) => {
	app ??= createAppFromEnv();
	return handle(app)(request);
};

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
