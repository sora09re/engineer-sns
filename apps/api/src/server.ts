import { serve } from "@hono/node-server";

import { readEnv } from "./env";
import { createAppFromEnv } from "./index";

const port = readEnv().API_PORT;

serve({ fetch: createAppFromEnv().fetch, port }, () => {
	console.log(`API: http://localhost:${port}/api`);
});
