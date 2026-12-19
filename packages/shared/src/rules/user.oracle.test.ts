import fc from "fast-check";
import { differs, oracleProperty, pass } from "@tanstack/oracles";

import { findUserValuesError } from "./user";
import { ideographicSpace, isBlank, whitespaceChars } from "./whitespace-model-oracle";

type Website = {
	before: string;
	scheme: "http" | "https" | "ftp" | "file" | "javascript" | "";
	host: string;
	path: string;
	after: string;
};
type History = {
	name?: string;
	username?: string;
	email?: string;
	bio?: string | null;
	website?: Website | null;
};

const BIO_MAX = 160;
const requiredFields = [
	["name", "名前"],
	["username", "ユーザーネーム"],
	["email", "メールアドレス"],
] as const;
const websiteMessage = "ウェブサイトは http:// か https:// で始まる URL を入力してください。";

const space = fc.string({ unit: fc.constantFrom(...whitespaceChars), maxLength: 3 });
const filled = fc
	.tuple(space, fc.constantFrom<string>("a", "あ", "0", "@"), fc.string({ maxLength: 4 }), space)
	.map(
		(parts) => parts.join(""),
		(value) => {
			if (typeof value !== "string" || value.length === 0) throw new Error("not a filled value");
			return ["", value.slice(0, 1), value.slice(1), ""];
		},
	);
const required = fc.option(fc.oneof(space, filled), { nil: undefined });
const bio = fc.option(
	fc.oneof(
		fc.string({ unit: fc.constantFrom("a", "あ", " ", "\n"), maxLength: BIO_MAX + 10 }),
		fc.string({ unit: fc.constantFrom("a", "あ"), minLength: BIO_MAX - 2, maxLength: BIO_MAX + 2 }),
	),
	{ nil: undefined },
);
const scheme = fc.constantFrom<Website["scheme"]>("http", "https", "ftp", "file", "javascript", "");
const path = fc.constantFrom("", "/", "/path?q=1", "/users/me#top");
const website: fc.Arbitrary<Website> = fc.oneof(
	fc.record({
		before: space,
		scheme,
		host: fc.constantFrom("example.com", "localhost", "a.b.example", "127.0.0.1"),
		path,
		after: space,
	}),
	fc.record({ before: space, scheme, host: fc.constant(""), path: fc.constant(""), after: space }),
	fc.record({ before: space, scheme: fc.constant(""), host: fc.constant(""), path, after: space }),
);
const history: fc.Arbitrary<History> = fc.record(
	{
		name: required,
		username: required,
		email: required,
		bio: fc.oneof(bio, fc.constant(null)),
		website: fc.oneof(fc.option(website, { nil: undefined }), fc.constant(null)),
	},
	{ requiredKeys: [] },
);

const websiteText = ({ before, scheme, host, path, after }: Website) => {
	return `${before}${scheme ? `${scheme}://` : ""}${host}${path}${after}`;
};

type Expected = { law: string; message: string | null };

const expectedError = (h: History): Expected => {
	for (const [field, label] of requiredFields) {
		const value = h[field];
		if (value !== undefined && isBlank(value)) {
			return { law: "required field", message: `${label}を入力してください。` };
		}
	}
	if (h.bio && h.bio.length > BIO_MAX) {
		return { law: "bio length", message: `自己紹介は${BIO_MAX}文字以内で入力してください。` };
	}
	const site = h.website;
	if (site && !isBlank(websiteText(site))) {
		const http = site.scheme === "http" || site.scheme === "https";
		if (!http || site.host === "") return { law: "website", message: websiteMessage };
	}
	return { law: "no error", message: null };
};

const sample: Website = {
	before: "",
	scheme: "https",
	host: "example.com",
	path: "",
	after: "",
};

oracleProperty({
	id: "rules.user.values-error",
	law: {
		statement:
			"どの入力についても、findUserValuesError は、渡したのに空白しかない最初の必須の項目（名前、ユーザーネーム、メールアドレスの順）のエラーを返し、なければ 160 文字を超える自己紹介のエラー、なければ前後の空白を除いて空でなく http:// か https:// のあとにホストがないウェブサイトのエラーを返し、どれもなければ null を返す。",
		authority:
			"packages/shared/src/rules/user.test.ts（4d22513）のテスト: 必須の項目の順、自己紹介の上限ちょうど、受け付けるウェブサイトと断るウェブサイトの例。",
		limits:
			"渡さなかった項目は問わない（プロフィールの更新は変える項目だけを送る）。自己紹介の文字は基本多言語面に限る。サロゲートペアを 1 文字と 2 文字のどちらで数えるかは決めていない（production は 2 文字と数え、絵文字 81 個を断る）。ウェブサイトのスキームは小文字に限る。https:example.com のように // のない形と、https:///x のように // のあとに / が続く形は作らない（production はどちらも受け付けるが、メッセージの「http:// で始まる」とは合わない）。",
	},
	owns: ["src/rules/user.ts#findUserValuesError"],
	histories: {
		arbitrary: history,
		runs: 300,
		fixedSeeds: [20261205],
		states: ["required field", "bio length", "website", "no error"],
		constructed: [
			{
				name: "空白だけの 2 番目の必須項目",
				enters: ["required field"],
				build: (): History => ({
					name: "a",
					username: `${ideographicSpace}\n`,
					email: "",
					bio: "a".repeat(BIO_MAX + 5),
				}),
			},
			{
				name: "上限ちょうどの自己紹介",
				enters: ["no error"],
				build: (): History => ({ bio: "あ".repeat(BIO_MAX), website: sample }),
			},
			{
				name: "上限を 1 文字超える自己紹介",
				enters: ["bio length"],
				build: (): History => ({
					bio: "a".repeat(BIO_MAX + 1),
					website: { ...sample, scheme: "ftp" },
				}),
			},
			{
				name: "ホストのない https",
				enters: ["website"],
				build: (): History => ({ website: { ...sample, host: "" } }),
			},
			{
				name: "空白で囲んだ http の URL",
				enters: ["no error"],
				build: (): History => ({
					website: {
						...sample,
						before: " ",
						scheme: "http",
						path: "/path?q=1",
						after: ideographicSpace,
					},
				}),
			},
			{
				name: "空白だけのウェブサイト",
				enters: ["no error"],
				build: (): History => ({
					website: { before: " ", scheme: "", host: "", path: "", after: "\n" },
				}),
			},
		],
	},
	model: (h) => expectedError(h),
	reached: (_h, _trace, expected) => [expected.law],
	driver: (h, observe) => {
		const website = h.website ? websiteText(h.website) : h.website;
		try {
			observe("error", findUserValuesError({ ...h, website }));
		} catch (error) {
			observe("error", { threw: String(error) });
		}
	},
	check: (_values, trace, expected) => {
		return differs("error", expected.law, trace[0]?.value, expected.message) ?? pass;
	},
	calibrations: [
		{
			name: "空白だけの項目を埋まっているとみなす",
			law: "required field",
			history: { constructed: "空白だけの 2 番目の必須項目" },
			corrupt: (trace) =>
				trace.map((o) => ({ ...o, value: "自己紹介は160文字以内で入力してください。" })),
		},
		{
			name: "上限ちょうどの自己紹介を断る",
			law: "no error",
			history: { constructed: "上限ちょうどの自己紹介" },
			corrupt: (trace) =>
				trace.map((o) => ({ ...o, value: "自己紹介は160文字以内で入力してください。" })),
		},
		{
			name: "ホストのない URL を受け付ける",
			law: "website",
			history: { constructed: "ホストのない https" },
			corrupt: (trace) => trace.map((o) => ({ ...o, value: null })),
		},
	],
});
