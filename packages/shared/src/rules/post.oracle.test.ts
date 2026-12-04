import fc from "fast-check";
import { differs, oracleProperty, pass } from "@tanstack/oracles";

import { isValidPostContent } from "./post";
import { isBlank, whitespaceChars } from "./whitespace-model-oracle";

const unit = fc.oneof(
	{ arbitrary: fc.constantFrom(...whitespaceChars), weight: 4 },
	{ arbitrary: fc.constantFrom("a", "0", "_", "あ", "`", "\u200b", "\u0085"), weight: 1 },
	{ arbitrary: fc.string({ unit: "binary", minLength: 1, maxLength: 1 }), weight: 1 },
);
const content = fc.string({ unit, maxLength: 12 });

const blank = "空白だけの本文";
const visible = "見える文字がある本文";

oracleProperty({
	id: "rules.post.valid-content",
	law: {
		statement:
			"どの文字列についても、ECMAScript の空白でない文字が 1 つでもあるときに限り isValidPostContent は true を返す。",
		authority:
			"packages/shared/src/rules/post.test.ts（4d22513）のテスト: 空文字と空白・改行だけの本文は投稿できず、空白でない文字が 1 つでもあれば投稿できる。",
		limits:
			"空白は ECMA-262 の WhiteSpace と LineTerminator（全角空白や NBSP を含む）。書記素の単位では考えず、サロゲートの片割れも 1 文字として扱う。本文の長さは 12 文字まで。",
	},
	owns: ["src/rules/post.ts#isValidPostContent"],
	histories: {
		arbitrary: content,
		runs: 200,
		fixedSeeds: [20261205],
		states: [blank, visible],
		constructed: [
			{ name: "空文字", enters: [blank], build: () => "" },
			{ name: "全角空白と改行だけ", enters: [blank], build: () => "\u3000\n \u00a0" },
			{ name: "空白で囲んだ 1 文字", enters: [visible], build: () => "\u3000\nあ \t" },
		],
	},
	model: (text) => !isBlank(text),
	reached: (_text, _trace, expected) => [expected ? visible : blank],
	driver: (text, observe) => {
		try {
			observe("valid", isValidPostContent(text));
		} catch (error) {
			observe("valid", { threw: String(error) });
		}
	},
	check: (_text, trace, expected) => {
		return differs("valid", "valid content", trace[0]?.value, expected) ?? pass;
	},
	calibrations: [
		{
			name: "空白だけの本文を投稿できるとする",
			law: "valid content",
			history: { constructed: "全角空白と改行だけ" },
			corrupt: (trace) => trace.map((o) => ({ ...o, value: true })),
		},
	],
});
