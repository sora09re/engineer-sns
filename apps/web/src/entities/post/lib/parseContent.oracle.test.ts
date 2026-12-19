import fc from "fast-check";
import { differs, oracleProperty, pass } from "@tanstack/oracles";

import { parseContent } from "./parseContent";

const fence = "```";

const observeParts = (content: string, observe: (checkpoint: string, value: unknown) => void) => {
	try {
		observe("parts", parseContent(content));
	} catch (error) {
		observe("parts", { threw: String(error) });
	}
};

const backtickHeavy = fc.string({ unit: fc.constantFrom("`", "a", "1", "\n", " "), maxLength: 24 });

type Segment = { type: "text" | "code"; offset: number; raw: string };

const expectedSegments = (content: string): Segment[] => {
	const segments: Segment[] = [];
	let start = 0;
	let index = 0;
	while (index <= content.length) {
		if (index === content.length || content.startsWith(fence, index)) {
			segments.push({
				type: segments.length % 2 === 0 ? "text" : "code",
				offset: start,
				raw: content.slice(start, index),
			});
			if (index === content.length) break;
			index += fence.length;
			start = index;
		} else {
			index += 1;
		}
	}
	return segments;
};

type Part = { type: string; content: string; offset: number };

oracleProperty({
	id: "post.parse-content.segments",
	law: {
		statement:
			"どの文字列についても、parseContent の部分は ``` で区切った数だけあり、テキストとコードが交互に並び、各部分の offset は元の本文でその部分が始まる位置で、テキストはその位置からの文字列そのもの、コードはその位置からの文字列の末尾である。",
		authority:
			"apps/web/src/entities/post/lib/parseContent.test.ts（4d22513）のテスト: どんな本文でも、テキストとコードが交互に並び、各部分は元の本文のその位置にある。",
		limits:
			"本文の長さは 24 文字まで。バッククォート 4 つ以上の囲みや、行頭でない ``` を特別に扱うかは決めていない（production は ``` が現れるたびに区切る）。",
	},
	owns: ["src/entities/post/lib/parseContent.ts#parseContent"],
	histories: {
		arbitrary: backtickHeavy,
		runs: 200,
		fixedSeeds: [20261205],
		states: ["コードブロックがある", "コードブロックがない"],
		constructed: [
			{ name: "コードだけの本文", enters: ["コードブロックがある"], build: () => "```" },
			{ name: "バッククォート 2 つ", enters: ["コードブロックがない"], build: () => "a``" },
			{ name: "連続する囲み", enters: ["コードブロックがある"], build: () => "``````a`" },
		],
	},
	model: expectedSegments,
	reached: (_content, _trace, expected) => [
		expected.length > 1 ? "コードブロックがある" : "コードブロックがない",
	],
	driver: (content, observe) => observeParts(content, observe),
	check: (_content, trace, expected) => {
		const parts = trace[0]?.value as Part[] | { threw: string };
		if (!Array.isArray(parts)) return differs("parts", "segments", parts, expected) ?? pass;
		const shape = (list: { type: string; offset: number }[]) =>
			list.map(({ type, offset }) => ({ type, offset }));
		return (
			differs("parts", "segments", shape(parts), shape(expected)) ??
			parts.reduce<ReturnType<typeof differs>>((found, part, index) => {
				if (found) return found;
				const raw = expected[index]?.raw;
				const fits =
					raw !== undefined &&
					(part.type === "text" ? part.content === raw : raw.endsWith(part.content));
				return fits ? undefined : differs("parts", "segments", part.content, raw);
			}, undefined) ??
			pass
		);
	},
	calibrations: [
		{
			name: "コードの位置を ``` の位置にする",
			law: "segments",
			history: { constructed: "コードだけの本文" },
			corrupt: (trace) =>
				trace.map((o) => ({
					...o,
					value: (o.value as Part[]).map((part) => ({
						...part,
						offset: Math.max(0, part.offset - 3),
					})),
				})),
		},
	],
});

type CodeBlock = { language: string; padding: string; body: string };
type Document = {
	head: string;
	blocks: { code: CodeBlock; after: string }[];
	unclosed: CodeBlock | undefined;
};

const plainUnit = fc.oneof(
	fc.constantFrom("\n", " ", "\t", "あ", "a", "'", "=", ";"),
	fc.string({ unit: "binary", minLength: 1, maxLength: 1 }).filter((char) => char !== "`"),
);
const plain = fc.string({ unit: plainUnit, maxLength: 12 });
const language = fc.string({
	unit: fc.constantFrom(..."abcdefghijklmnopqrstuvwxyzABCXYZ0189+#.-_"),
	minLength: 1,
	maxLength: 12,
});
const looksLikeLanguageLine = (body: string) => {
	const newline = body.indexOf("\n");
	if (newline <= 0) return false;
	const line = body.slice(0, newline);
	const word = line.replace(/[ \t]+$/, "");
	return word.length > 0 && [...word].every((char) => !/\s/.test(char) && char !== "`");
};
const codeBlock: fc.Arbitrary<CodeBlock> = fc.oneof(
	fc.record({ language, padding: fc.constantFrom("", " ", "\t "), body: plain }),
	fc.record({
		language: fc.constant(""),
		padding: fc.constant(""),
		body: plain.filter((body) => !looksLikeLanguageLine(body)),
	}),
);
const document: fc.Arbitrary<Document> = fc.record({
	head: plain,
	blocks: fc.array(fc.record({ code: codeBlock, after: plain }), { maxLength: 4 }),
	unclosed: fc.option(codeBlock, { nil: undefined }),
});

const heading = (code: CodeBlock) => {
	return code.language ? `${code.language}${code.padding}\n` : "";
};
const opening = (code: CodeBlock) => `${fence}${heading(code)}${code.body}`;
const render = ({ head, blocks, unclosed }: Document) => {
	return (
		head +
		blocks.map(({ code, after }) => `${opening(code)}${fence}${after}`).join("") +
		(unclosed ? opening(unclosed) : "")
	);
};

type ExpectedPart =
	| { type: "text"; content: string; offset: number }
	| { type: "code"; content: string; language: string | null; offset: number };

const expectedParts = ({ head, blocks, unclosed }: Document): ExpectedPart[] => {
	const parts: ExpectedPart[] = [];
	let offset = 0;
	const text = (content: string) => {
		parts.push({ type: "text", content, offset });
		offset += content.length + fence.length;
	};
	const code = (block: CodeBlock) => {
		parts.push({ type: "code", content: block.body, language: block.language || null, offset });
		offset += heading(block).length + block.body.length + fence.length;
	};
	text(head);
	for (const block of blocks) {
		code(block.code);
		text(block.after);
	}
	if (unclosed) code(unclosed);
	return parts;
};

const block = (language: string, body: string, padding = ""): CodeBlock => ({
	language,
	padding,
	body,
});

oracleProperty({
	id: "post.parse-content.round-trip",
	law: {
		statement:
			"テキストと、言語つきかなしのコードブロックを並べて作ったどの本文についても、parseContent は元のテキスト、コードの本文、言語（なければ null）、各部分の始まる位置を返す。閉じていない最後のコードブロックもコードとして返す。",
		authority:
			"apps/web/src/entities/post/lib/parseContent.test.ts（4d22513）のテスト: ``` で囲まれた部分をコードとして分け、先頭行を言語として取り除く。記号を含む言語名や後ろに空白のある言語名も言語にする。1 行目に空白をはさむなら言語にしない。前のコードブロックの言語を引き継がない。",
		limits:
			"言語の行は、``` のすぐあとの、空白とバッククォートを含まない語とそのあとのスペースかタブだけの 1 行。各テキストとコードの本文は 12 文字まで、コードブロックは閉じたものが 4 つまで。",
	},
	owns: ["src/entities/post/lib/parseContent.ts#parseContent"],
	histories: {
		arbitrary: document,
		runs: 200,
		fixedSeeds: [20261205],
		states: ["言語つき", "言語なし", "閉じていない"],
		constructed: [
			{
				name: "言語つきのあとの言語なし",
				enters: ["言語つき", "言語なし"],
				build: (): Document => ({
					head: "前\n",
					blocks: [
						{ code: block("ts", "a\n"), after: "\n" },
						{ code: block("", "\nb\n"), after: "\n後" },
					],
					unclosed: undefined,
				}),
			},
			{
				name: "記号と後ろの空白のある言語名",
				enters: ["言語つき"],
				build: (): Document => ({
					head: "",
					blocks: [{ code: block("c++", "int a;\n", "\t "), after: "" }],
					unclosed: undefined,
				}),
			},
			{
				name: "1 行目に空白をはさむ本文",
				enters: ["言語なし"],
				build: (): Document => ({
					head: "",
					blocks: [{ code: block("", "const a;\n"), after: "" }],
					unclosed: undefined,
				}),
			},
			{
				name: "閉じていないコードブロック",
				enters: ["言語つき", "閉じていない"],
				build: (): Document => ({ head: "a", blocks: [], unclosed: block("js", "x") }),
			},
		],
	},
	model: expectedParts,
	reached: (doc) => {
		const codes = [...doc.blocks.map(({ code }) => code), ...(doc.unclosed ? [doc.unclosed] : [])];
		return [
			...(codes.some((code) => code.language) ? ["言語つき"] : []),
			...(codes.some((code) => !code.language) ? ["言語なし"] : []),
			...(doc.unclosed ? ["閉じていない"] : []),
		];
	},
	driver: (doc, observe) => observeParts(render(doc), observe),
	check: (_doc, trace, expected) => {
		return differs("parts", "round trip", trace[0]?.value, expected) ?? pass;
	},
	calibrations: [
		{
			name: "前のコードブロックの言語を引き継ぐ",
			law: "round trip",
			history: { constructed: "言語つきのあとの言語なし" },
			corrupt: (trace) =>
				trace.map((o) => ({
					...o,
					value: (o.value as ExpectedPart[]).map((part) =>
						part.type === "code" ? { ...part, language: "ts" } : part,
					),
				})),
		},
	],
});
