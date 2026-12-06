import fc from "fast-check";
import { InfiniteQueryObserver, QueryClient, QueryObserver } from "@tanstack/react-query";
import { differs, type Observation, oracleProperty, pass, type Verdict } from "@tanstack/oracles";

import type { PostView } from "./http";
import { afterPostCreated, afterPostLiked, queryKeys } from "./query-cache";

type Post = {
	id: string;
	createdAt: string;
	parentPostId: string | null;
	isLiked: boolean;
	likeCount: number;
};

type Page = Post[];
type Timeline = Page[] | null;

const ids = ["p1", "p2", "p3", "p4", "p5"];
const times = [
	"2026-01-01T00:00:00.000000Z",
	"2026-01-01T00:00:01.000000Z",
	"2026-01-01T00:00:02.000000Z",
];

const post = (id: fc.Arbitrary<string>, parentPostId: fc.Arbitrary<string | null>) => {
	return fc.record({
		id,
		createdAt: fc.constantFrom(...times),
		parentPostId,
		isLiked: fc.boolean(),
		likeCount: fc.integer({ min: 1, max: 5 }),
	});
};

const listed = fc.uniqueArray(post(fc.constantFrom(...ids), fc.constant(null)), {
	maxLength: 5,
	selector: (item) => item.id,
});

const isNewer = (a: Post, b: Post) => {
	return a.createdAt === b.createdAt ? a.id > b.id : a.createdAt > b.createdAt;
};

const newestFirst = (items: Post[]) => {
	return [...items].sort((a, b) => (isNewer(a, b) ? -1 : 1));
};

const pagesOf = (items: Post[], size: number): Page[] => {
	const sorted = newestFirst(items);
	const pages: Page[] = [];
	for (let at = 0; at < sorted.length; at += size) pages.push(sorted.slice(at, at + size));
	return pages.length === 0 ? [[]] : pages;
};

const toCache = (pages: Page[]) => ({
	pages: pages.map((items, index) => ({
		items,
		nextCursor: index === pages.length - 1 ? null : `c${index + 1}`,
	})),
	pageParams: pages.map((_, index) => (index === 0 ? undefined : `c${index}`)),
});

const fromCache = (data: unknown): Timeline => {
	if (data === undefined) return null;
	return (data as ReturnType<typeof toCache>).pages.map((page) => page.items);
};

const valueAt = (trace: ReadonlyArray<Observation>, checkpoint: string) => {
	return trace.find((o) => o.checkpoint === checkpoint)?.value;
};

const createClient = () => {
	return new QueryClient({
		defaultOptions: { queries: { retry: false, staleTime: Number.POSITIVE_INFINITY } },
	});
};

const at = (time: number, id: string, values: Partial<Post> = {}): Post => ({
	id,
	createdAt: times[time]!,
	parentPostId: null,
	isLiked: false,
	likeCount: 1,
	...values,
});

type CreatedHistory = {
	timeline: { present: boolean; items: Post[]; pageSize: number };
	fetching: boolean;
	otherFetching: boolean;
	staleBefore: boolean;
	created: { kind: "posts"; posts: Post[] } | { kind: "comment"; post: Post };
};

type CreatedPlan = {
	timeline: Timeline;
	pageSize: number;
	fetching: boolean;
	otherFetching: boolean;
	staleBefore: boolean;
	created: Post[];
	comment: boolean;
};

const createdHistory: fc.Arbitrary<CreatedHistory> = fc.record({
	timeline: fc.record({
		present: fc.boolean(),
		items: listed,
		pageSize: fc.integer({ min: 1, max: 3 }),
	}),
	fetching: fc.boolean(),
	otherFetching: fc.boolean(),
	staleBefore: fc.boolean(),
	created: fc.oneof(
		{
			arbitrary: fc.record({
				kind: fc.constant("posts" as const),
				posts: fc.uniqueArray(post(fc.constantFrom(...ids, "p6", "p7"), fc.constant(null)), {
					minLength: 1,
					maxLength: 3,
					selector: (item) => item.id,
				}),
			}),
			weight: 4,
		},
		{
			arbitrary: fc.record({
				kind: fc.constant("comment" as const),
				post: post(fc.constant("p8"), fc.constant("p1")),
			}),
			weight: 1,
		},
	),
});

const resolveCreated = (history: CreatedHistory): CreatedPlan => {
	const { present, items } = history.timeline;
	const shown = present || history.fetching;
	const pageSize = history.fetching ? Number.POSITIVE_INFINITY : history.timeline.pageSize;
	return {
		timeline: shown ? pagesOf(items, pageSize) : null,
		pageSize,
		fetching: history.fetching,
		otherFetching: history.otherFetching,
		staleBefore: shown && history.staleBefore,
		created: history.created.kind === "posts" ? history.created.posts : [history.created.post],
		comment: history.created.kind === "comment",
	};
};

const hasPost = (pages: Page[], id: string) => {
	return pages.some((page) => page.some((item) => item.id === id));
};

const insertCreated = (pages: Page[], created: Post): Page[] => {
	if (hasPost(pages, created.id)) return pages;
	return pages.map((page, index) => (index === 0 ? newestFirst([...page, created]) : page));
};

const serverList = (items: Post[], created: Post) => {
	return items.some((item) => item.id === created.id) ? items : newestFirst([...items, created]);
};

const allAlready = (plan: CreatedPlan) => {
	return plan.created.every(
		(created) => plan.timeline !== null && hasPost(plan.timeline, created.id),
	);
};

const anyValue = "どちらでもよい";

type Allowed<T> = T | typeof anyValue;

type CreatedExpected = {
	timeline: Timeline;
	returned: Record<string, boolean> | null;
	timelineRefetched: Allowed<boolean | null>;
	timelineStale: Allowed<boolean | null>;
	refetched: Record<string, boolean>;
	stale: Record<string, boolean>;
};

const expectedTimeline = (plan: CreatedPlan): Timeline => {
	if (plan.comment || plan.timeline === null) return plan.timeline;
	if (plan.fetching) return [plan.created.reduce(serverList, plan.timeline.flat())];
	return plan.created.reduce(insertCreated, plan.timeline);
};

const expectedTimelineStale = (plan: CreatedPlan): Allowed<boolean | null> => {
	if (plan.timeline === null) return null;
	if (plan.comment || plan.fetching) return anyValue;
	if (!plan.staleBefore) return false;
	return allAlready(plan) ? true : anyValue;
};

const expectedCreated = (plan: CreatedPlan): CreatedExpected => {
	const shown = plan.timeline !== null;
	return {
		timeline: expectedTimeline(plan),
		returned: plan.comment
			? { userPosts: true, comments: true, profile: false, ...(shown ? { timeline: true } : {}) }
			: null,
		timelineRefetched: !shown ? null : plan.fetching ? anyValue : plan.comment,
		timelineStale: expectedTimelineStale(plan),
		refetched: { userPosts: true, comments: true, profile: false },
		stale: { detail: true, search: true, followers: false },
	};
};

type Server = {
	pending: (() => void)[];
	calls: Record<string, number>;
	completed: Record<string, number>;
};

const respond = <T>(server: Server, name: string, value: (call: number) => T) => {
	const call = (server.calls[name] = (server.calls[name] ?? 0) + 1);
	const result = value(call);
	return new Promise<T>((resolve) => {
		server.pending.push(() => {
			server.completed[name] = Math.max(server.completed[name] ?? 0, call);
			resolve(result);
		});
	});
};

const settle = async (queryClient: QueryClient, server: Server) => {
	for (let round = 0; round < 200; round++) {
		await new Promise((resolve) => setTimeout(resolve, 0));
		if (queryClient.isFetching() === 0 && server.pending.length === 0) return;
		server.pending.splice(0).forEach((resolve) => resolve());
	}
	throw new Error("クエリの取得が 200 回のやり取りで終わらない");
};

const activeKeys = () => ({
	userPosts: queryKeys.posts.user("u1"),
	comments: queryKeys.posts.comments("p1"),
	profile: queryKeys.users.profile("u1"),
});

const inactiveKeys = () => ({
	detail: queryKeys.posts.detail("p1"),
	search: queryKeys.posts.search("k"),
	followers: queryKeys.follows.followers("u1"),
});

const runCreated = async (
	plan: CreatedPlan,
	observe: (checkpoint: string, value: unknown) => void,
) => {
	const queryClient = createClient();
	const server: Server = { pending: [], calls: {}, completed: {} };
	const unsubscribes: (() => void)[] = [];
	try {
		const timelineKey = queryKeys.posts.timeline();
		let saved = plan.timeline?.flat() ?? [];
		const pageAt = (cursor: string | undefined) => {
			const pages = pagesOf(saved, plan.pageSize);
			const index = cursor === undefined ? 0 : Number(cursor.slice(1));
			return toCache(pages).pages[index] ?? { items: [], nextCursor: null };
		};
		const timeline =
			plan.timeline &&
			new InfiniteQueryObserver(queryClient, {
				queryKey: timelineKey,
				queryFn: ({ pageParam }) => respond(server, "timeline", () => pageAt(pageParam)),
				initialPageParam: undefined as string | undefined,
				getNextPageParam: (last) => last.nextCursor ?? undefined,
			});
		if (timeline) unsubscribes.push(timeline.subscribe(() => {}));
		const observers = Object.fromEntries(
			Object.entries(activeKeys()).map(([name, queryKey]) => {
				const observer = new QueryObserver(queryClient, {
					queryKey,
					queryFn: () => respond(server, name, (version) => ({ name, version })),
				});
				unsubscribes.push(observer.subscribe(() => {}));
				return [name, observer];
			}),
		);
		for (const [name, queryKey] of Object.entries(inactiveKeys())) {
			queryClient.setQueryData(queryKey, { name });
		}
		await settle(queryClient, server);
		while (timeline?.getCurrentResult().hasNextPage) {
			const next = timeline.fetchNextPage();
			await settle(queryClient, server);
			await next;
		}
		if (plan.staleBefore) {
			await queryClient.invalidateQueries({ queryKey: timelineKey, refetchType: "none" });
		}
		const inFlight = plan.fetching ? timeline?.refetch() : undefined;
		if (plan.otherFetching) void observers.userPosts!.refetch();
		const marks = Object.fromEntries(
			["timeline", ...Object.keys(observers)].map((name) => [name, (server.calls[name] ?? 0) + 1]),
		);
		const refetchedSince = () => {
			return Object.fromEntries(
				Object.keys(observers).map((name) => [name, (server.completed[name] ?? 0) >= marks[name]!]),
			);
		};
		const returns: unknown[] = [];
		for (const created of plan.created) {
			if (!plan.comment) saved = serverList(saved, created);
			returns.push(afterPostCreated(queryClient, created as PostView));
		}
		let returned: Record<string, boolean> | null = null;
		const whenReturned = Promise.all(returns).then(() => {
			returned = {
				...refetchedSince(),
				...(timeline ? { timeline: (server.completed.timeline ?? 0) >= marks.timeline! } : {}),
			};
		});
		await settle(queryClient, server);
		await whenReturned;
		await inFlight?.catch(() => undefined);
		observe("timeline", fromCache(queryClient.getQueryData(timelineKey)));
		observe("returned", plan.comment ? returned : null);
		observe("timelineRefetched", timeline ? (server.calls.timeline ?? 0) >= marks.timeline! : null);
		observe(
			"timelineStale",
			timeline ? (queryClient.getQueryState(timelineKey)?.isInvalidated ?? false) : null,
		);
		observe("refetched", refetchedSince());
		observe(
			"stale",
			Object.fromEntries(
				Object.entries(inactiveKeys()).map(([name, queryKey]) => [
					name,
					queryClient.getQueryState(queryKey)?.isInvalidated ?? false,
				]),
			),
		);
	} catch (error) {
		observe("timeline", { threw: String(error) });
	} finally {
		unsubscribes.forEach((unsubscribe) => unsubscribe());
		queryClient.clear();
	}
};

const judge = (
	trace: ReadonlyArray<Observation>,
	expected: CreatedExpected,
	law: string,
): Verdict => {
	for (const checkpoint of Object.keys(expected) as (keyof CreatedExpected)[]) {
		const owed = expected[checkpoint];
		if (owed === anyValue) continue;
		const found = differs(checkpoint, law, valueAt(trace, checkpoint), owed);
		if (found) return found;
	}
	return pass;
};

const comment = "コメントを作る";
const whileFetching = "タイムラインの取得中に作る";
const otherFetching = "ほかの投稿のクエリの取得中に作る";
const already = "タイムラインにもうある投稿を作る";
const staleAlready = "古くなっていたタイムラインにもうある投稿だけを作る";
const middle = "1 ページ目の途中に入る";
const head = "1 ページ目の先頭に入る";
const noTimeline = "タイムラインを読み込んでいない";
const severalPages = "2 ページ以上ある";
const severalCreated = "続けて 2 件以上作る";

const reachedCreated = (plan: CreatedPlan) => {
	const states: string[] = [];
	if (plan.comment) states.push(comment);
	if (plan.fetching) states.push(whileFetching);
	if (plan.otherFetching) states.push(otherFetching);
	if (plan.timeline === null) states.push(noTimeline);
	if ((plan.timeline?.length ?? 0) >= 2) states.push(severalPages);
	if (!plan.comment && plan.created.length >= 2) states.push(severalCreated);
	if (plan.timeline && !plan.comment) {
		if (plan.staleBefore && allAlready(plan)) states.push(staleAlready);
		let pages = plan.timeline;
		for (const created of plan.created) {
			const first = pages[0]!;
			if (hasPost(pages, created.id)) {
				states.push(already);
			} else {
				const index = first.findIndex((item) => !isNewer(item, created));
				states.push(index === 0 || first.length === 0 ? head : middle);
			}
			pages = insertCreated(pages, created);
		}
	}
	return states;
};

oracleProperty({
	id: "query-cache.post-created",
	law: {
		statement:
			"表示中のタイムラインとトップレベルの投稿のどの並びについても、afterPostCreated のあと、作った投稿はタイムラインの 1 ページ目に新しい順（作成日時、同じなら ID の大きい順）を保って 1 回だけ入り、もうどこかのページにあれば何も変わらず、取得中に作っても取得が終わったタイムラインに残る。タイムラインは取り直さず古くもせず、ほかの投稿のクエリは古くして表示中なら取り直し、ユーザーとフォローのクエリには触らない。コメントならタイムラインの中身は変えず、投稿のクエリをすべて古くし、返す Promise は表示中の投稿のクエリを取り直し終えてから解決する。",
		authority:
			"apps/web/src/shared/api/query-cache.test.ts（ae3b087）のテスト: 作った投稿をタイムラインの 1 ページ目の先頭に入れる、タイムラインは取り直さずほかの表示中の投稿のクエリは取り直す、取得している最中に作っても取得が終わったタイムラインに作った投稿が残る、もうあれば二重に入れない、応答が前後してもサーバーと同じ新しい順に並べる、コメントなら（await したあとに）表示中の投稿のクエリをすべて取り直している。",
		limits:
			"新しい順は 1 ページ目の中で保つ。作った投稿が 2 ページ目以降の先頭より古いと 1 ページ目の末尾に入り、ページをまたいだ新しい順は崩れる（サーバーの時計が戻らない限り起きない）。タイムラインは読み込んでいないか表示中かのどちらかで、表示していないキャッシュだけの状態は作らない。古くなっていたタイムラインに投稿が入ったあと古いままかは決めていない。取得中に作る履歴はタイムラインを 1 ページにし、そのとき取り直したかどうかは見ない。コメントは 1 件だけ作り、トップレベルの投稿と混ぜない。投稿は 5 件、作るのは 3 件まで。",
	},
	owns: ["src/shared/api/query-cache.ts#afterPostCreated"],
	histories: {
		arbitrary: createdHistory,
		runs: 50,
		fixedSeeds: [20261205],
		states: [
			comment,
			whileFetching,
			otherFetching,
			already,
			staleAlready,
			middle,
			head,
			noTimeline,
			severalPages,
			severalCreated,
		],
		constructed: [
			{
				name: "2 ページ目がある 1 ページ目の途中に入る",
				enters: [middle, severalPages],
				build: (): CreatedHistory => ({
					timeline: {
						present: true,
						items: [at(2, "p3"), at(0, "p2"), at(0, "p1")],
						pageSize: 2,
					},
					fetching: false,
					otherFetching: false,
					staleBefore: false,
					created: { kind: "posts", posts: [at(1, "p6")] },
				}),
			},
			{
				name: "前後した応答を続けて入れ、もうある投稿は入れない",
				enters: [head, middle, already, severalCreated],
				build: (): CreatedHistory => ({
					timeline: { present: true, items: [at(0, "p1"), at(1, "p2")], pageSize: 3 },
					fetching: false,
					otherFetching: false,
					staleBefore: false,
					created: {
						kind: "posts",
						posts: [at(2, "p7"), at(2, "p6"), at(0, "p1", { likeCount: 5 })],
					},
				}),
			},
			{
				name: "取得中に作る",
				enters: [whileFetching, head],
				build: (): CreatedHistory => ({
					timeline: { present: true, items: [at(0, "p1")], pageSize: 1 },
					fetching: true,
					otherFetching: false,
					staleBefore: false,
					created: { kind: "posts", posts: [at(2, "p6")] },
				}),
			},
			{
				name: "ほかの投稿のクエリの取得中に作る",
				enters: [otherFetching, head],
				build: (): CreatedHistory => ({
					timeline: { present: true, items: [], pageSize: 1 },
					fetching: false,
					otherFetching: true,
					staleBefore: false,
					created: { kind: "posts", posts: [at(0, "p6")] },
				}),
			},
			{
				name: "古くなっていたタイムラインにもうある投稿を作る",
				enters: [staleAlready, already],
				build: (): CreatedHistory => ({
					timeline: { present: true, items: [at(0, "p1")], pageSize: 1 },
					fetching: false,
					otherFetching: false,
					staleBefore: true,
					created: { kind: "posts", posts: [at(0, "p1")] },
				}),
			},
			{
				name: "読み込んでいないタイムラインにコメントを作る",
				enters: [comment, noTimeline],
				build: (): CreatedHistory => ({
					timeline: { present: false, items: [], pageSize: 1 },
					fetching: false,
					otherFetching: false,
					staleBefore: false,
					created: { kind: "comment", post: at(2, "p8", { parentPostId: "p1" }) },
				}),
			},
		],
	},
	resolve: resolveCreated,
	model: expectedCreated,
	reached: (plan) => reachedCreated(plan),
	driver: runCreated,
	check: (_plan, trace, expected) => judge(trace, expected, "post created"),
	calibrations: [
		{
			name: "作った投稿を 1 ページ目の先頭に置く",
			law: "post created",
			history: { constructed: "2 ページ目がある 1 ページ目の途中に入る" },
			corrupt: (trace) =>
				trace.map((o) => {
					if (o.checkpoint !== "timeline") return o;
					const [first = [], ...rest] = o.value as Page[];
					const created = first.find((item) => item.id === "p6")!;
					const others = first.filter((item) => item !== created);
					return { ...o, value: [[created, ...others], ...rest] };
				}),
		},
		{
			name: "取得中の古い応答で作った投稿が消える",
			law: "post created",
			history: { constructed: "取得中に作る" },
			corrupt: (trace) =>
				trace.map((o) => (o.checkpoint === "timeline" ? { ...o, value: [[at(0, "p1")]] } : o)),
		},
		{
			name: "コメントの取り直しを待たずに返す",
			law: "post created",
			history: { constructed: "読み込んでいないタイムラインにコメントを作る" },
			corrupt: (trace) =>
				trace.map((o) =>
					o.checkpoint === "returned"
						? { ...o, value: { userPosts: false, comments: false, profile: false } }
						: o,
				),
		},
	],
});

type LikedHistory = {
	timeline: { items: Post[]; pageSize: number };
	userPosts: Post[];
	detail: Post | null;
	otherDetail: Post | null;
	target: string;
	like: boolean;
};

const likedHistory: fc.Arbitrary<LikedHistory> = fc.record({
	timeline: fc.record({ items: listed, pageSize: fc.integer({ min: 1, max: 3 }) }),
	userPosts: listed,
	detail: fc.option(post(fc.constantFrom(...ids), fc.constantFrom<string | null>(null, "p1")), {
		nil: null,
	}),
	otherDetail: fc.option(post(fc.constantFrom(...ids), fc.constant(null)), { nil: null }),
	target: fc.constantFrom(...ids),
	like: fc.boolean(),
});

type LikedPlan = {
	timeline: Page[];
	userPosts: Page[];
	detail: Post | null;
	otherDetail: Post | null;
	target: string;
	like: boolean;
};

const resolveLiked = (history: LikedHistory): LikedPlan => ({
	timeline: pagesOf(history.timeline.items, history.timeline.pageSize),
	userPosts: pagesOf(history.userPosts, 3),
	detail: history.detail && { ...history.detail, id: history.target },
	otherDetail: history.otherDetail,
	target: history.target,
	like: history.like,
});

type LikedExpected = {
	timeline: Page[];
	userPosts: Page[];
	detail: Post | null;
	otherDetail: Post | null;
	profile: unknown;
	stale: boolean;
};

const liked = (target: string, like: boolean) => {
	return (item: Post): Post => {
		if (item.id !== target || item.isLiked === like) return item;
		return { ...item, isLiked: like, likeCount: like ? item.likeCount + 1 : item.likeCount - 1 };
	};
};

const profileOf = (target: string) => ({ id: target, isLiked: false, likeCount: 1 });

const expectedLiked = (plan: LikedPlan): LikedExpected => {
	const patch = liked(plan.target, plan.like);
	return {
		timeline: plan.timeline.map((page) => page.map(patch)),
		userPosts: plan.userPosts.map((page) => page.map(patch)),
		detail: plan.detail && patch(plan.detail),
		otherDetail: plan.otherDetail && patch(plan.otherDetail),
		profile: profileOf(plan.target),
		stale: false,
	};
};

const runLiked = (plan: LikedPlan, observe: (checkpoint: string, value: unknown) => void) => {
	const queryClient = createClient();
	const keys = {
		timeline: queryKeys.posts.timeline(),
		userPosts: queryKeys.posts.user("u1"),
		detail: queryKeys.posts.detail(plan.target),
		otherDetail: queryKeys.posts.detail("other"),
		profile: queryKeys.users.profile(plan.target),
	};
	try {
		queryClient.setQueryData(keys.timeline, toCache(plan.timeline));
		queryClient.setQueryData(keys.userPosts, toCache(plan.userPosts));
		queryClient.setQueryData(keys.detail, plan.detail);
		queryClient.setQueryData(keys.otherDetail, plan.otherDetail);
		queryClient.setQueryData(keys.profile, profileOf(plan.target));
		afterPostLiked(queryClient, plan.target, plan.like);
		observe("caches", {
			timeline: fromCache(queryClient.getQueryData(keys.timeline)),
			userPosts: fromCache(queryClient.getQueryData(keys.userPosts)),
			detail: queryClient.getQueryData(keys.detail),
			otherDetail: queryClient.getQueryData(keys.otherDetail),
			profile: queryClient.getQueryData(keys.profile),
			stale: Object.values(keys).some(
				(key) => queryClient.getQueryState(key)?.isInvalidated ?? false,
			),
		});
	} catch (error) {
		observe("caches", { threw: String(error) });
	} finally {
		queryClient.clear();
	}
};

const like = "いいねする";
const unlike = "取り消す";
const unchanged = "すでにその状態";
const everywhere = "一覧と詳細の両方にある";
const otherPost = "ほかの投稿の詳細がある";

const reachedLiked = (plan: LikedPlan) => {
	const copies = [...plan.timeline.flat(), ...plan.userPosts.flat(), plan.detail].filter(
		(item): item is Post => item?.id === plan.target,
	);
	const states: string[] = [];
	for (const item of copies) {
		if (item.isLiked === plan.like) states.push(unchanged);
		else states.push(plan.like ? like : unlike);
	}
	if (plan.detail && plan.timeline.flat().some((item) => item.id === plan.target)) {
		states.push(everywhere);
	}
	if (plan.otherDetail && plan.otherDetail.id !== plan.target) states.push(otherPost);
	return states;
};

oracleProperty({
	id: "query-cache.post-liked",
	law: {
		statement:
			"読み込んだ投稿の一覧と詳細のどの組み合わせについても、afterPostLiked(postId, like) のあと、その ID の投稿だけが、どの一覧のどのページでも詳細でも、isLiked が like になり、isLiked が変わったときに限って likeCount が 1 増える（取り消しなら減る）。ほかの投稿、ユーザーのクエリ、読み込んでいない詳細（null）はそのままで、どのクエリも古くしない。",
		authority:
			"apps/web/src/shared/api/query-cache.test.ts（ae3b087）のテスト: その投稿だけを、読み込んだすべての一覧と詳細でいいね済みにし、数を 1 増やす。取り直さない。取り消すと数を 1 減らす。すでにその状態なら数を変えない。",
		limits:
			"一覧はタイムラインとユーザーの投稿の 2 つ、詳細はその投稿とほかの 1 件。ユーザーのクエリは同じ ID を持つ 1 件だけ置く。投稿は一覧ごとに 5 件まで、likeCount は 1 から 5。",
	},
	owns: ["src/shared/api/query-cache.ts#afterPostLiked"],
	histories: {
		arbitrary: likedHistory,
		runs: 100,
		fixedSeeds: [20261205],
		states: [like, unlike, unchanged, everywhere, otherPost],
		constructed: [
			{
				name: "一覧と詳細でいいねする",
				enters: [like, everywhere, otherPost],
				build: (): LikedHistory => ({
					timeline: { items: [at(2, "p1"), at(1, "p2"), at(0, "p3")], pageSize: 2 },
					userPosts: [at(0, "p3", { isLiked: false, likeCount: 2 })],
					detail: at(0, "p3", { likeCount: 2 }),
					otherDetail: at(1, "p2"),
					target: "p3",
					like: true,
				}),
			},
			{
				name: "取り消しと、すでにその状態",
				enters: [unlike, unchanged],
				build: (): LikedHistory => ({
					timeline: { items: [at(1, "p1", { isLiked: true, likeCount: 3 })], pageSize: 1 },
					userPosts: [at(1, "p1", { isLiked: false, likeCount: 2 })],
					detail: null,
					otherDetail: null,
					target: "p1",
					like: false,
				}),
			},
		],
	},
	resolve: resolveLiked,
	model: expectedLiked,
	reached: (plan) => reachedLiked(plan),
	driver: runLiked,
	check: (_plan, trace, expected) => {
		return differs("caches", "post liked", valueAt(trace, "caches"), expected) ?? pass;
	},
	calibrations: [
		{
			name: "すでにいいね済みでも数を増やす",
			law: "post liked",
			history: { constructed: "取り消しと、すでにその状態" },
			corrupt: (trace) =>
				trace.map((o) => {
					const caches = o.value as LikedExpected;
					return {
						...o,
						value: { ...caches, userPosts: [[at(1, "p1", { isLiked: false, likeCount: 1 })]] },
					};
				}),
		},
	],
});
