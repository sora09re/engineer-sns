import type { HonoRequest } from "hono";
import { createMiddleware } from "hono/factory";
import { HTTPException } from "hono/http-exception";

export const unstorableTextMessage = "使えない文字が含まれています。";

const jsonMediaType = /^application\/([\w.-]+\+)?json\s*(;|$)/i;

const isStorableText = (text: string) => {
	return text.isWellFormed() && !text.includes("\u0000");
};

const hasUnstorableText = (value: unknown): boolean => {
	if (typeof value === "string") {
		return !isStorableText(value);
	}
	if (value !== null && typeof value === "object") {
		return Object.entries(value).some(([key, item]) => {
			return !isStorableText(key) || hasUnstorableText(item);
		});
	}
	return false;
};

const jsonOf = (req: HonoRequest) => {
	if (!jsonMediaType.test(req.header("Content-Type") ?? "")) {
		return undefined;
	}
	return req.json().catch(() => undefined);
};

export const rejectUnstorableText = createMiddleware(async (c, next) => {
	if (hasUnstorableText([c.req.queries(), await jsonOf(c.req)])) {
		throw new HTTPException(422, { message: unstorableTextMessage });
	}
	await next();
});
