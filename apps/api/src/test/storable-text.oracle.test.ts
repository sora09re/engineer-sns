import fc from "fast-check";
import { differs, type Observation, oracleProperty, pass } from "@tanstack/oracles";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";

import { rejectUnstorableText } from "../presentation/middleware/storable-text";

type Json =
	| { kind: "string"; value: string }
	| { kind: "number"; value: number }
	| { kind: "null" }
	| { kind: "array"; items: Json[] }
	| { kind: "object"; entries: [string, Json][] };

type Body = { kind: "json" | "broken"; value: Json };

type History = { query: [string, string][]; contentType: string | null; body: Body };

type Observed = { status: number; message?: string; received?: string };
type Expected = { status: 422; message: string } | { status: 200; received: string };

const unstorableMessage = "使えない文字が含まれています。";

const queryUnit = fc.oneof(
	{ arbitrary: fc.constantFrom("a", "あ", "😀", " ", "&", "=", "%", "_"), weight: 6 },
	{ arbitrary: fc.constant("\u0000"), weight: 1 },
);
const jsonUnit = fc.oneof(
	{ arbitrary: fc.constantFrom("a", "あ", "😀", " ", "\\", '"', "\u0001", "�"), weight: 6 },
	{ arbitrary: fc.constantFrom("\u0000", "\ud800", "\udbff", "\udc00", "\udfff"), weight: 1 },
	{ arbitrary: fc.constantFrom("\ud83d", "\ude00"), weight: 1 },
);
const queryText = fc.string({ unit: queryUnit, minLength: 1, maxLength: 4 });
const jsonText = fc.string({ unit: jsonUnit, maxLength: 4 });
const jsonKey = fc.oneof(
	{ arbitrary: jsonText, weight: 5 },
	{ arbitrary: fc.constant("__proto__"), weight: 1 },
);

const { json } = fc.letrec<{ json: Json; leaf: Json; array: Json; object: Json }>((tie) => ({
	json: fc.oneof({ depthSize: "small" }, tie("leaf"), tie("array"), tie("object")),
	leaf: fc.oneof(
		fc.record({ kind: fc.constant("string" as const), value: jsonText }),
		fc.record({ kind: fc.constant("number" as const), value: fc.integer({ min: 0, max: 9 }) }),
		fc.record({ kind: fc.constant("null" as const) }),
	),
	array: fc.record({
		kind: fc.constant("array" as const),
		items: fc.array(tie("json"), { maxLength: 3 }),
	}),
	object: fc.record({
		kind: fc.constant("object" as const),
		entries: fc.uniqueArray(fc.tuple(jsonKey, tie("json")), {
			maxLength: 3,
			selector: ([key]) => key,
		}),
	}),
}));

const jsonTypes = [
	"application/json",
	"application/json; charset=utf-8",
	"Application/JSON",
	"application/json ;charset=utf-8",
	"application/vnd.api+json",
	"application/merge-patch+json;charset=UTF-8",
];
const otherTypes = [
	"text/plain",
	"application/x-www-form-urlencoded",
	"application/jsonp",
	"text/json",
	"application/json-seq",
];

const history: fc.Arbitrary<History> = fc.record({
	query: fc.array(fc.tuple(fc.oneof(fc.constantFrom("q", "cursor"), queryText), queryText), {
		maxLength: 3,
	}),
	contentType: fc.oneof(
		{ arbitrary: fc.constantFrom<string | null>(...jsonTypes), weight: 4 },
		{ arbitrary: fc.constantFrom<string | null>(...otherTypes, null), weight: 2 },
	),
	body: fc.record({
		kind: fc.oneof(
			{ arbitrary: fc.constant("json" as const), weight: 4 },
			{ arbitrary: fc.constant("broken" as const), weight: 1 },
		),
		value: json,
	}),
});

const serialize = (value: Json): string => {
	switch (value.kind) {
		case "string":
			return JSON.stringify(value.value);
		case "number":
			return String(value.value);
		case "null":
			return "null";
		case "array":
			return `[${value.items.map(serialize).join(",")}]`;
		case "object":
			return `{${value.entries.map(([key, item]) => `${JSON.stringify(key)}:${serialize(item)}`).join(",")}}`;
	}
};

const bodyText = (body: Body) => `${serialize(body.value)}${body.kind === "broken" ? "}" : ""}`;

const textsOf = (value: Json): string[] => {
	switch (value.kind) {
		case "string":
			return [value.value];
		case "array":
			return value.items.flatMap(textsOf);
		case "object":
			return value.entries.flatMap(([key, item]) => [key, ...textsOf(item)]);
		default:
			return [];
	}
};

const depthOf = (value: Json): number => {
	if (value.kind === "array") return 1 + Math.max(0, ...value.items.map(depthOf));
	if (value.kind === "object")
		return 1 + Math.max(0, ...value.entries.map(([, item]) => depthOf(item)));
	return 0;
};

const loneSurrogate = /[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/;

const isUnstorable = (text: string) => text.includes("\u0000") || loneSurrogate.test(text);

const isJsonMediaType = (contentType: string | null) => {
	const essence = contentType?.split(";")[0]?.trim().toLowerCase() ?? "";
	const [type, subtype = ""] = essence.split("/");
	return type === "application" && (subtype === "json" || /^[\w.-]+\+json$/.test(subtype));
};

const queryRejects = (history: History) => history.query.some((pair) => pair.some(isUnstorable));

const jsonBodyRejects = (history: History) => {
	return (
		isJsonMediaType(history.contentType) &&
		history.body.kind === "json" &&
		textsOf(history.body.value).some(isUnstorable)
	);
};

const model = (history: History): Expected => {
	if (queryRejects(history) || jsonBodyRejects(history)) {
		return { status: 422, message: unstorableMessage };
	}
	return { status: 200, received: bodyText(history.body) };
};

const queryKeyRejected = "クエリのキーで弾く";
const queryValueRejected = "クエリの値で弾く";
const jsonKeyRejected = "JSON のキーで弾く";
const deepValueRejected = "入れ子の JSON の値で弾く";
const suffixRejected = "+json の本文で弾く";
const otherTypeIgnored = "JSON でない本文の文字は見ない";
const brokenIgnored = "壊れた JSON の文字は見ない";
const pairedHalvesPass = "片割れ 2 つがペアになった本文は通す";
const passed = "通す";

const hasUnstorableKey = (value: Json): boolean => {
	if (value.kind === "array") return value.items.some(hasUnstorableKey);
	if (value.kind !== "object") return false;
	return value.entries.some(([key, item]) => isUnstorable(key) || hasUnstorableKey(item));
};

const reached = (history: History, _trace: ReadonlyArray<Observation>, expected: Expected) => {
	const states: string[] = [];
	if (history.query.some(([key]) => isUnstorable(key))) states.push(queryKeyRejected);
	if (history.query.some(([, value]) => isUnstorable(value))) states.push(queryValueRejected);
	const unstorableBody = textsOf(history.body.value).some(isUnstorable);
	if (jsonBodyRejects(history)) {
		if (hasUnstorableKey(history.body.value)) states.push(jsonKeyRejected);
		if (depthOf(history.body.value) >= 2) states.push(deepValueRejected);
		if (!/^application\/json/i.test(history.contentType ?? "")) states.push(suffixRejected);
	} else if (unstorableBody && !queryRejects(history)) {
		states.push(isJsonMediaType(history.contentType) ? brokenIgnored : otherTypeIgnored);
	}
	if (expected.status === 200) {
		states.push(passed);
		if (textsOf(history.body.value).some((text) => /[\ud800-\udbff][\udc00-\udfff]/.test(text))) {
			states.push(pairedHalvesPass);
		}
	}
	return states;
};

const urlOf = (query: [string, string][]) => {
	const search = query
		.map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
		.join("&");
	return `http://localhost/api/any?${search}`;
};

const app = new Hono()
	.use(rejectUnstorableText)
	.post("*", async (c) => c.json({ received: await c.req.text() }))
	.onError((error, c) => {
		if (error instanceof HTTPException) {
			return c.json({ message: error.message }, error.status);
		}
		return c.json({ message: String(error) }, 500);
	});

const driver = async (history: History, observe: (checkpoint: string, value: unknown) => void) => {
	try {
		const res = await app.request(urlOf(history.query), {
			method: "POST",
			headers: history.contentType === null ? {} : { "Content-Type": history.contentType },
			body: bodyText(history.body),
		});
		observe("response", { status: res.status, ...((await res.json()) as object) });
	} catch (error) {
		observe("response", { status: -1, message: String(error) });
	}
};

const observedOf = (trace: ReadonlyArray<Observation>) => trace[0]?.value as Observed | undefined;

const string = (value: string): Json => ({ kind: "string", value });
const object = (...entries: [string, Json][]): Json => ({ kind: "object", entries });
const array = (...items: Json[]): Json => ({ kind: "array", items });

const histories = {
	arbitrary: history,
	runs: 100,
	fixedSeeds: [20261205],
	states: [
		queryKeyRejected,
		queryValueRejected,
		jsonKeyRejected,
		deepValueRejected,
		suffixRejected,
		otherTypeIgnored,
		brokenIgnored,
		pairedHalvesPass,
		passed,
	],
	constructed: [
		{
			name: "クエリのキーに NUL",
			enters: [queryKeyRejected],
			build: (): History => ({
				query: [["a\u0000", "a"]],
				contentType: "application/json",
				body: { kind: "json", value: object(["a", string("あ")]) },
			}),
		},
		{
			name: "JSON でない本文のクエリの値に NUL",
			enters: [queryValueRejected],
			build: (): History => ({
				query: [
					["q", "a"],
					["q", "\u0000"],
				],
				contentType: "text/plain",
				body: { kind: "json", value: string("a") },
			}),
		},
		{
			name: "入れ子の JSON のキーに片割れ",
			enters: [jsonKeyRejected, deepValueRejected],
			build: (): History => ({
				query: [],
				contentType: "application/json; charset=utf-8",
				body: {
					kind: "json",
					value: object(["a", array(object(["\udc00", { kind: "null" }]))]),
				},
			}),
		},
		{
			name: "+json の配列の奥の値に NUL",
			enters: [deepValueRejected, suffixRejected],
			build: (): History => ({
				query: [["cursor", "a"]],
				contentType: "application/vnd.api+json",
				body: { kind: "json", value: array(string("a"), array(string("\u0000"))) },
			}),
		},
		{
			name: "text/plain の本文に NUL",
			enters: [otherTypeIgnored, passed],
			build: (): History => ({
				query: [["q", "a"]],
				contentType: "text/plain",
				body: { kind: "json", value: object(["a", string("\u0000")]) },
			}),
		},
		{
			name: "壊れた JSON に片割れ",
			enters: [brokenIgnored, passed],
			build: (): History => ({
				query: [],
				contentType: "application/json",
				body: { kind: "broken", value: object(["a", string("\ud800")]) },
			}),
		},
		{
			name: "片割れ 2 つがペアになった本文と __proto__",
			enters: [pairedHalvesPass, passed],
			build: (): History => ({
				query: [["q", "😀"]],
				contentType: "Application/JSON",
				body: {
					kind: "json",
					value: object(["__proto__", object(["a", string("😀")])]),
				},
			}),
		},
	],
};

const decision =
	"Decision by sora09re (GitHub sora09re), 2026-12-05: U+0000 を含む入力と孤立したサロゲートを含む入力は、どの入口でも 422「使えない文字が含まれています。」で弾く。";

oracleProperty({
	id: "api.storable-text.reject",
	law: {
		statement:
			"どのクエリと本文についても、rejectUnstorableText を通るリクエストは、クエリのキーか値、または JSON の本文（application/json か application/*+json）の深さを問わないキーか文字列の値のどれかに U+0000 か孤立したサロゲートがあれば 422「使えない文字が含まれています。」になる。",
		authority: `${decision} JSON のメディアタイプは RFC 8259 の application/json と、RFC 6839 の +json 接尾辞。`,
		limits:
			"JSON でない Content-Type の本文と、JSON として読めない本文の中の文字は見ない（routes の検証が 400 や 422 にする）。メディアタイプは決めた 11 通りと Content-Type なしから選ぶ。クエリは URL エンコードした値だけを送り、孤立したサロゲートはクエリに載らない（URL にするとき U+FFFD になる）。文字列は 4 単位まで、JSON は 3 段ほどまで。",
	},
	owns: ["src/presentation/middleware/storable-text.ts"],
	histories,
	model,
	reached,
	driver,
	check: (_history, trace, expected) => {
		const observed = observedOf(trace);
		if (expected.status !== 422) return pass;
		return (
			differs(
				"response",
				"reject",
				{ status: observed?.status, message: observed?.message },
				expected,
			) ?? pass
		);
	},
	calibrations: [
		{
			name: "入れ子の値を見ずに通したとする",
			law: "reject",
			history: { constructed: "+json の配列の奥の値に NUL" },
			corrupt: (trace) => trace.map((o) => ({ ...o, value: { status: 200, received: "" } })),
		},
	],
});

oracleProperty({
	id: "api.storable-text.pass-through",
	law: {
		statement:
			"どのクエリと本文についても、reject の法則で弾かれないリクエストは、rejectUnstorableText を通って次の処理に届き、次の処理は送られた本文と同じ文字列を読める。",
		authority: `${decision} 弾くのは使えない文字を含む入力だけで、ほかは routes が自分の検証で扱う。`,
		limits:
			"次の処理は c.req.text() で本文を読む。JSON の本文は空白のない形で送るので、読み直した JSON と送った文字列は同じになる。",
	},
	owns: ["src/presentation/middleware/storable-text.ts"],
	histories,
	model,
	reached,
	driver,
	check: (_history, trace, expected) => {
		const observed = observedOf(trace);
		if (expected.status !== 200) return pass;
		return (
			differs(
				"response",
				"pass through",
				{ status: observed?.status, received: observed?.received },
				expected,
			) ?? pass
		);
	},
	calibrations: [
		{
			name: "text/plain の本文の NUL で弾いたとする",
			law: "pass through",
			history: { constructed: "text/plain の本文に NUL" },
			corrupt: (trace) =>
				trace.map((o) => ({ ...o, value: { status: 422, message: unstorableMessage } })),
		},
	],
});
