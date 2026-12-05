import fc from "fast-check";
import { differs, type Observation, oracleProperty, pass, type Verdict } from "@tanstack/oracles";

import { setupApp } from "./app";
import { withRollback } from "./db";
import { posts } from "../infrastructure/db/schema";
import { createUser } from "./fixtures";

type Target = "post" | "comment";
type Submission = { target: Target; content: string };
type History = Submission[];

type Expected = { status: 201 } | { status: 422; message: string };
type Parent = "送り先の投稿" | "ほかの投稿" | "なし";

type Observed = {
	status: number;
	message?: string;
	content?: string;
	readBack?: string;
	parent?: Parent;
};

const emptyMessage = "本文を入力してください。";
const unstorableMessage = "使えない文字が含まれています。";

const unit = fc.oneof(
	{ arbitrary: fc.constantFrom(" ", "　", "\n", "\t"), weight: 3 },
	{ arbitrary: fc.constantFrom("\u0000", "\ud800", "\udbff", "\udc00", "\udfff"), weight: 2 },
	{ arbitrary: fc.constantFrom("a", "あ", "😀", "%", "\\", "�"), weight: 2 },
	{ arbitrary: fc.string({ unit: "binary", minLength: 1, maxLength: 1 }), weight: 1 },
);
const submission = fc.record({
	target: fc.constantFrom<Target>("post", "comment"),
	content: fc.string({ unit, maxLength: 8 }),
});
const histories = fc.array(submission, { minLength: 1, maxLength: 4 });

const isBlank = (content: string) => /^\s*$/u.test(content);

const isHigh = (unit: number) => unit >= 0xd800 && unit <= 0xdbff;
const isLow = (unit: number) => unit >= 0xdc00 && unit <= 0xdfff;

const hasLoneSurrogate = (content: string) => {
	for (let index = 0; index < content.length; index++) {
		const unit = content.charCodeAt(index);
		if (isHigh(unit) && isLow(content.charCodeAt(index + 1))) {
			index++;
		} else if (isHigh(unit) || isLow(unit)) {
			return true;
		}
	}
	return false;
};

const hasPairFromHalves = (content: string) => /[\ud800-\udbff][\udc00-\udfff]/.test(content);

const expectedFor = (content: string): Expected => {
	if (content.includes("\u0000") || hasLoneSurrogate(content)) {
		return { status: 422, message: unstorableMessage };
	}
	if (isBlank(content)) {
		return { status: 422, message: emptyMessage };
	}
	return { status: 201 };
};

const post = "投稿に送る";
const comment = "コメントに送る";
const blank = "空白だけの本文";
const nul = "NUL 文字を含む本文";
const lone = "サロゲートの片割れを含む本文";
const pair = "片割れ 2 つがペアになった本文";
const accepted = "受け付けられる本文";

const contentState = (content: string) => {
	if (content.includes("\u0000")) return nul;
	if (hasLoneSurrogate(content)) return lone;
	if (isBlank(content)) return blank;
	if (hasPairFromHalves(content)) return pair;
	return accepted;
};

const sharedHistories = {
	arbitrary: histories,
	runs: 25,
	fixedSeeds: [20261205],
	bases: 1,
	states: [post, comment, blank, nul, lone, pair, accepted],
	constructed: [
		{
			name: "空白だけの投稿",
			enters: [post, blank],
			build: (): History => [{ target: "post", content: "　\n" }],
		},
		{
			name: "NUL 文字を含む投稿",
			enters: [post, nul],
			build: (): History => [{ target: "post", content: "a\u0000b" }],
		},
		{
			name: "サロゲートの片割れを含む投稿",
			enters: [post, lone],
			build: (): History => [{ target: "post", content: "\ud800x" }],
		},
		{
			name: "片割れ 2 つがペアになった投稿",
			enters: [post, pair],
			build: (): History => [{ target: "post", content: "😀" }],
		},
		{
			name: "受け付けられる投稿",
			enters: [post, accepted],
			build: (): History => [{ target: "post", content: " a\\%" }],
		},
		{
			name: "コメントの空白、NUL、片割れ、受け付け",
			enters: [comment, blank, nul, lone, accepted],
			build: (): History => [
				{ target: "comment", content: "\t" },
				{ target: "comment", content: "\u0000" },
				{ target: "comment", content: "\udfffa" },
				{ target: "comment", content: "あ" },
			],
		},
	],
};

const model = (history: History) => history.map(({ content }) => expectedFor(content));

const reached = (history: History) => {
	return history.flatMap(({ target, content }) => [
		target === "post" ? post : comment,
		contentState(content),
	]);
};

const parentRelation = (parentPostId: string | null, parentId: string): Parent => {
	if (parentPostId === null) return "なし";
	return parentPostId === parentId ? "送り先の投稿" : "ほかの投稿";
};

const submit = async (
	app: Awaited<ReturnType<typeof setupApp>>,
	accountId: string,
	parentId: string,
	path: string,
	content: string,
): Promise<Observed> => {
	try {
		const res = await app.send("POST", path, accountId, { content });
		const body = (await res.json()) as { id?: string; content?: string; message?: string };
		if (res.status !== 201) {
			return { status: res.status, message: body.message };
		}
		const read = (await (await app.get(`/api/posts/${body.id}`, accountId)).json()) as {
			content: string;
			parentPostId: string | null;
		};
		return {
			status: 201,
			content: body.content,
			readBack: read.content,
			parent: parentRelation(read.parentPostId, parentId),
		};
	} catch (error) {
		return { status: -1, message: String(error) };
	}
};

const driver = async (history: History, observe: (checkpoint: string, value: unknown) => void) => {
	await withRollback(async (db) => {
		const app = await setupApp(db);
		const me = await createUser(db, "oracle");
		const [parent] = await db
			.insert(posts)
			.values({ authorId: me.id, content: "親の投稿" })
			.returning();
		for (const [index, { target, content }] of history.entries()) {
			const path = target === "post" ? "/api/posts" : `/api/posts/${parent!.id}/comments`;
			observe(`submit ${index}`, await submit(app, me.id, parent!.id, path, content));
		}
	});
};

const corruptSubmits = (trace: ReadonlyArray<Observation>, value: (o: Observed) => Observed) => {
	return trace.map((o) => {
		return o.checkpoint.startsWith("submit ") ? { ...o, value: value(o.value as Observed) } : o;
	});
};

const observedAt = (trace: ReadonlyArray<Observation>, index: number) => {
	return trace.find((o) => o.checkpoint === `submit ${index}`)?.value as Observed | undefined;
};

const statusOf = (observed: Observed | undefined) => {
	if (!observed) return undefined;
	return observed.status === 201
		? { status: 201 }
		: { status: observed.status, message: observed.message };
};

const firstViolation = (
	history: History,
	target: Target,
	judge: (submission: Submission, observed: Observed | undefined, expected: Expected) => Verdict,
	expected: Expected[],
	trace: ReadonlyArray<Observation>,
): Verdict => {
	for (const [index, submission] of history.entries()) {
		if (submission.target !== target) continue;
		const verdict = judge(submission, observedAt(trace, index), expected[index]!);
		if (verdict !== pass) return verdict;
	}
	return pass;
};

const judgeStatus = (law: string) => {
	return (_: Submission, observed: Observed | undefined, expected: Expected) => {
		return differs("status", law, statusOf(observed), expected) ?? pass;
	};
};

const judgeRoundTrip = (law: string) => {
	return ({ content }: Submission, observed: Observed | undefined) => {
		if (observed?.status !== 201) return pass;
		return (
			differs("content", law, observed.content, content) ??
			differs("readBack", law, observed.readBack, content) ??
			pass
		);
	};
};

const judgeNoServerError = (law: string) => {
	return (_: Submission, observed: Observed | undefined) => {
		const status = observed?.status;
		return status === 201 || status === 422
			? pass
			: (differs("status", law, status, "201 か 422") ?? pass);
	};
};

const decision =
	"Decision by sora09re (GitHub sora09re), 2026-12-05: U+0000 を含む入力と孤立したサロゲートを含む入力は、どの入口でも 422「使えない文字が含まれています。」で弾く。受け付けた本文は送ったとおりに返す。";

oracleProperty({
	id: "api.post-content.accept",
	law: {
		statement:
			"どの文字列についても、POST /api/posts は、U+0000 か孤立したサロゲートを含めば 422「使えない文字が含まれています。」を、ECMAScript の空白だけなら 422「本文を入力してください。」を、それ以外なら 201 を返す。",
		authority: `apps/api/src/test/create-post.test.ts（c0fa7dd）: 空か空白だけの本文は 422。${decision}`,
		limits:
			"本文は 8 単位まで。単位は空白、U+0000、サロゲートの片割れ、ASCII、かな、絵文字、U+FFFD と、binary の 1 文字。1 つの履歴で 4 件まで送る。",
	},
	owns: [
		"src/application/create-post.ts#createPost",
		"src/presentation/middleware/storable-text.ts#isStorableText",
	],
	histories: sharedHistories,
	model,
	reached,
	driver,
	check: (history, trace, expected) => {
		return firstViolation(history, "post", judgeStatus("accept"), expected, trace);
	},
	calibrations: [
		{
			name: "NUL 文字を含む投稿を受け付けたとする",
			law: "accept",
			history: { constructed: "NUL 文字を含む投稿" },
			corrupt: (trace) => corruptSubmits(trace, () => ({ status: 201 })),
		},
	],
});

oracleProperty({
	id: "api.post-content.round-trip",
	law: {
		statement:
			"どの文字列についても、POST /api/posts が 201 で受け付けた本文は、その応答でも GET /api/posts/:id でも、送った文字列と同じで返る。",
		authority: `README.md（c0fa7dd）の機能「投稿」。${decision}`,
		limits: "応答と GET の content だけを見る。投稿者や作成日時は見ない。",
	},
	owns: [
		"src/application/create-post.ts#createPost",
		"src/presentation/middleware/storable-text.ts#isStorableText",
	],
	histories: sharedHistories,
	model,
	reached,
	driver,
	check: (history, trace, expected) => {
		return firstViolation(history, "post", judgeRoundTrip("round trip"), expected, trace);
	},
	calibrations: [
		{
			name: "受け付けた本文を U+FFFD に置き換えて返したとする",
			law: "round trip",
			history: { constructed: "受け付けられる投稿" },
			corrupt: (trace) => corruptSubmits(trace, (o) => ({ ...o, readBack: "�" })),
		},
	],
});

oracleProperty({
	id: "api.post-content.no-server-error",
	law: {
		statement: "どの文字列についても、POST /api/posts の応答は 201 か 422 で、500 にならない。",
		authority: `apps/api/src/presentation/http-app.ts（c0fa7dd）: 500 は想定外のエラーにだけ返す。${decision}`,
		limits: "ステータスだけを見る。メッセージは accept の法則が見る。",
	},
	owns: [
		"src/application/create-post.ts#createPost",
		"src/presentation/middleware/storable-text.ts#isStorableText",
	],
	histories: sharedHistories,
	model,
	reached,
	driver,
	check: (history, trace) => {
		return firstViolation(history, "post", judgeNoServerError("no server error"), [], trace);
	},
	calibrations: [
		{
			name: "NUL 文字を含む投稿で 500 を返したとする",
			law: "no server error",
			history: { constructed: "NUL 文字を含む投稿" },
			corrupt: (trace) => corruptSubmits(trace, () => ({ status: 500 })),
		},
	],
});

oracleProperty({
	id: "api.post-content.comment",
	law: {
		statement:
			"どの文字列についても、POST /api/posts/:id/comments は、accept、round trip、no server error の 3 つの法則を POST /api/posts と同じように満たし、受け付けたコメントは GET /api/posts/:id で、送り先の投稿を parentPostId に持って返る。",
		authority: `apps/api/src/test/create-comment.test.ts（c0fa7dd）: コメントも空か空白だけの本文は 422 で、作ったコメントの parentPostId は送り先の投稿。${decision} Decision by sora09re (GitHub sora09re), 2026-12-05: 受け付けたコメントは GET /api/posts/:id で送り先の投稿を parentPostId に持って返る。`,
		limits: "親の投稿は 1 件で、コメントへのコメントは送らない。",
	},
	owns: [
		"src/application/create-post.ts#createPost",
		"src/presentation/middleware/storable-text.ts#isStorableText",
	],
	histories: sharedHistories,
	model,
	reached,
	driver,
	check: (history, trace, expected) => {
		const status = judgeStatus("comment");
		const roundTrip = judgeRoundTrip("comment");
		return firstViolation(
			history,
			"comment",
			(submission, observed, expectedOne) => {
				const verdict = status(submission, observed, expectedOne);
				if (verdict !== pass) return verdict;
				const content = roundTrip(submission, observed);
				if (content !== pass || observed?.status !== 201) return content;
				return differs("parent", "comment", observed.parent, "送り先の投稿") ?? pass;
			},
			expected,
			trace,
		);
	},
	calibrations: [
		{
			name: "NUL 文字を含むコメントを受け付けたとする",
			law: "comment",
			history: { constructed: "コメントの空白、NUL、片割れ、受け付け" },
			corrupt: (trace) =>
				corruptSubmits(trace, () => ({ status: 201, content: "x", readBack: "x" })),
		},
		{
			name: "コメントをトップレベルの投稿として保存したとする",
			law: "comment",
			history: { constructed: "コメントの空白、NUL、片割れ、受け付け" },
			corrupt: (trace) => corruptSubmits(trace, (o) => ({ ...o, parent: "なし" })),
		},
	],
});
