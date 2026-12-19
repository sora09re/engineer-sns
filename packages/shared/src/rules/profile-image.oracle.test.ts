import fc from "fast-check";
import { differs, oracleProperty, pass } from "@tanstack/oracles";

import { isProfileImageMimeType, parseProfileImage } from "./profile-image";

type History = { contentType: string; size: number };

const MAX = 3 * 1024 * 1024;
const supported = ["image/gif", "image/jpeg", "image/png", "image/webp"];
const supportedAt = (n: number) => supported[n % supported.length] ?? "image/gif";

const contentType = fc.oneof(
	{ arbitrary: fc.constantFrom(...supported), weight: 3 },
	{
		arbitrary: fc.constantFrom(
			"image/jpg",
			"IMAGE/PNG",
			" image/png",
			"image/svg+xml",
			"image/heic",
			"",
		),
		weight: 2,
	},
	{ arbitrary: fc.string({ maxLength: 12 }), weight: 1 },
);
const size = fc.oneof(
	fc.integer({ min: 0, max: MAX }),
	fc.integer({ min: MAX + 1, max: 100 * 1024 * 1024 }),
	fc.constantFrom(0, MAX, MAX + 1),
);
const history: fc.Arbitrary<History> = fc.record({ contentType, size });

const formatError = "形式のエラー";
const sizeError = "大きさのエラー";
const accepted = "受け付ける";

type Expected = { law: string; result: unknown };

const expectedParse = ({ contentType, size }: History): Expected => {
	if (!supported.includes(contentType)) {
		return { law: formatError, result: { ok: false, error: "対応していない画像形式です。" } };
	}
	if (size > MAX) {
		return { law: sizeError, result: { ok: false, error: "画像は3MBまでです。" } };
	}
	return { law: accepted, result: { ok: true, contentType } };
};

oracleProperty({
	id: "rules.profile-image.parse",
	law: {
		statement:
			"どの形式と大きさについても、parseProfileImage は、形式が GIF・JPEG・PNG・WebP の MIME タイプと一致しなければ形式のエラーを、一致して 3MB を超えれば大きさのエラーを、それ以外はその形式を受け付けた結果を返す。",
		authority:
			"packages/shared/src/rules/profile-image.test.ts（4d22513）のテスト: 上限ちょうどは受け付け 1 バイト超えは断る、対応していない形式は大きさにかかわらず形式のエラー。",
		limits:
			"形式を大きさより先に見るので、大きすぎて形式も違う画像は形式のエラーになる。大きさはファイルのバイト数なので 0 から 100MB までの整数に限り、NaN や負の数、小数をどう扱うかは決めていない。",
	},
	owns: ["src/rules/profile-image.ts#parseProfileImage"],
	histories: {
		arbitrary: history,
		runs: 200,
		fixedSeeds: [20261205],
		states: [formatError, sizeError, accepted],
		constructed: [
			{
				name: "上限ちょうど",
				enters: [accepted],
				build: (h): History => ({ contentType: supportedAt(h.size), size: MAX }),
			},
			{
				name: "上限を 1 バイト超える",
				enters: [sizeError],
				build: (h): History => ({ contentType: supportedAt(h.size), size: MAX + 1 }),
			},
			{
				name: "大きすぎて形式も違う",
				enters: [formatError],
				build: (): History => ({ contentType: "image/svg+xml", size: MAX + 1 }),
			},
		],
	},
	model: expectedParse,
	reached: (_h, _trace, expected) => [expected.law],
	driver: (h, observe) => {
		try {
			observe("parse", parseProfileImage(h));
		} catch (error) {
			observe("parse", { threw: String(error) });
		}
	},
	check: (_h, trace, expected) => {
		return differs("parse", expected.law, trace[0]?.value, expected.result) ?? pass;
	},
	calibrations: [
		{
			name: "上限ちょうどを断る",
			law: accepted,
			history: { constructed: "上限ちょうど" },
			corrupt: (trace) =>
				trace.map((o) => ({ ...o, value: { ok: false, error: "画像は3MBまでです。" } })),
		},
		{
			name: "大きさを形式より先に見る",
			law: formatError,
			history: { constructed: "大きすぎて形式も違う" },
			corrupt: (trace) =>
				trace.map((o) => ({ ...o, value: { ok: false, error: "画像は3MBまでです。" } })),
		},
	],
});

const mimeSupported = "対応する形式";
const mimeOther = "対応しない形式";

oracleProperty({
	id: "rules.profile-image.mime-type",
	law: {
		statement:
			"どの文字列についても、isProfileImageMimeType は、それが image/gif・image/jpeg・image/png・image/webp のどれかとぴったり一致するときに限り true を返す。",
		authority:
			"packages/shared/src/rules/profile-image.test.ts（4d22513）のテスト: 対応している形式だけを受け付ける。",
		limits:
			"大文字小文字や前後の空白も区別する。形式の文字列は 12 文字までの任意の文字列と、紛らわしい値から選ぶ。",
	},
	owns: ["src/rules/profile-image.ts#isProfileImageMimeType"],
	histories: {
		arbitrary: contentType,
		runs: 200,
		fixedSeeds: [20261205],
		states: [mimeSupported, mimeOther],
		constructed: [
			{ name: "PNG", enters: [mimeSupported], build: () => "image/png" },
			{ name: "大文字の PNG", enters: [mimeOther], build: () => "IMAGE/PNG" },
		],
	},
	model: (type) => supported.includes(type),
	reached: (_type, _trace, expected) => [expected ? mimeSupported : mimeOther],
	driver: (type, observe) => {
		try {
			observe("supported", isProfileImageMimeType(type));
		} catch (error) {
			observe("supported", { threw: String(error) });
		}
	},
	check: (_type, trace, expected) => {
		return differs("supported", "mime type", trace[0]?.value, expected) ?? pass;
	},
	calibrations: [
		{
			name: "大文字の形式を受け付ける",
			law: "mime type",
			history: { constructed: "大文字の PNG" },
			corrupt: (trace) => trace.map((o) => ({ ...o, value: true })),
		},
	],
});
