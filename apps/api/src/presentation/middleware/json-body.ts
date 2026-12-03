import { zValidator } from "@hono/zod-validator";
import { HTTPException } from "hono/http-exception";
import type { z } from "zod";

export const jsonBody = <T extends z.ZodType>(schema: T, invalidMessage: string) => {
	return zValidator("json", schema, (result) => {
		if (!result.success) {
			throw new HTTPException(422, { message: invalidMessage });
		}
	});
};
