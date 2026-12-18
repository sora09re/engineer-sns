import { InfiniteQueryObserver, QueryClient, QueryObserver } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import type { PostView } from "./http";
import {
	afterPostCreated,
	afterPostDeleted,
	afterPostLiked,
	afterPostsChanged,
	afterUserRegistered,
	afterUsersChanged,
	queryKeys,
} from "./query-cache";

const unsubscribes: (() => void)[] = [];

afterEach(() => {
	unsubscribes.splice(0).forEach((unsubscribe) => unsubscribe());
});

const setup = () => {
	const queryClient = new QueryClient({
		defaultOptions: { queries: { retry: false, staleTime: Number.POSITIVE_INFINITY } },
	});
	const cached = async (queryKey: readonly unknown[], { active }: { active: boolean }) => {
		let fetchCount = 0;
		const queryFn = async () => {
			fetchCount += 1;
			return fetchCount;
		};
		await queryClient.fetchQuery({ queryKey, queryFn });
		if (active) {
			const observer = new QueryObserver(queryClient, { queryKey, queryFn });
			unsubscribes.push(observer.subscribe(() => {}));
		}
		return {
			refetched: () => fetchCount > 1,
			invalidated: () => queryClient.getQueryState(queryKey)?.isInvalidated ?? false,
		};
	};
	return { queryClient, cached };
};

describe("afterPostsChanged", () => {
	it("投稿のクエリを古くし、表示中のものを取り直す。ユーザーとフォローには触らない", async () => {
		const { queryClient, cached } = setup();
		const timeline = await cached(queryKeys.posts.timeline(), { active: true });
		const userPosts = await cached(queryKeys.posts.user("u1"), { active: false });
		const profile = await cached(queryKeys.users.profile("u1"), { active: true });
		const followers = await cached(queryKeys.follows.followers("u1"), { active: true });

		await afterPostsChanged(queryClient);

		expect(timeline.refetched()).toBe(true);
		expect(userPosts.refetched()).toBe(false);
		expect(userPosts.invalidated()).toBe(true);
		expect(profile.invalidated()).toBe(false);
		expect(followers.invalidated()).toBe(false);
	});
});

const createdPost = (values: Partial<PostView> = {}) => {
	return {
		id: "new",
		parentPostId: null,
		createdAt: "2026-01-01T00:00:01.000Z",
		...values,
	} as PostView;
};

describe("afterPostCreated", () => {
	it("作った投稿をタイムラインの 1 ページ目の先頭に入れる", () => {
		const { queryClient } = setup();
		const old = { id: "old", createdAt: "2026-01-01T00:00:00.000Z" } as PostView;
		queryClient.setQueryData(queryKeys.posts.timeline(), {
			pages: [
				{ items: [old], nextCursor: "c" },
				{ items: [], nextCursor: null },
			],
			pageParams: [undefined, "c"],
		});

		afterPostCreated(queryClient, createdPost());

		expect(queryClient.getQueryData(queryKeys.posts.timeline())).toEqual({
			pages: [
				{ items: [createdPost(), old], nextCursor: "c" },
				{ items: [], nextCursor: null },
			],
			pageParams: [undefined, "c"],
		});
	});

	it("タイムラインは取り直さず、ほかの表示中の投稿のクエリは取り直す", async () => {
		const { queryClient, cached } = setup();
		const timeline = await cached(queryKeys.posts.timeline(), { active: true });
		const userPosts = await cached(queryKeys.posts.user("u1"), { active: true });

		afterPostCreated(queryClient, createdPost());

		await vi.waitFor(() => expect(userPosts.refetched()).toBe(true));
		expect(timeline.refetched()).toBe(false);
		expect(timeline.invalidated()).toBe(false);
	});

	it("タイムラインを取得している最中に作っても、取得が終わったタイムラインに作った投稿が残る", async () => {
		const { queryClient } = setup();
		const saved = [createdPost({ id: "old" as PostView["id"] })];
		let respond: (() => void) | null = null;
		const observer = new InfiniteQueryObserver(queryClient, {
			queryKey: queryKeys.posts.timeline(),
			queryFn: async () => {
				const items = [...saved];
				await new Promise<void>((resolve) => {
					respond = resolve;
				});
				return { items, nextCursor: null };
			},
			initialPageParam: undefined as string | undefined,
			getNextPageParam: () => undefined,
		});
		unsubscribes.push(observer.subscribe(() => {}));
		const respondAll = async () => {
			while (queryClient.isFetching() > 0) {
				respond?.();
				await new Promise((resolve) => setTimeout(resolve, 0));
			}
		};
		await vi.waitFor(() => expect(respond).not.toBeNull());
		await respondAll();
		const inFlight = observer.refetch();
		await vi.waitFor(() => expect(queryClient.isFetching()).toBe(1));

		const created = createdPost();
		saved.unshift(created);
		afterPostCreated(queryClient, created);
		await respondAll();
		await inFlight;

		expect(observer.getCurrentResult().data?.pages[0]?.items).toEqual([created, saved[1]]);
	});

	it("取得し終えたタイムラインに作った投稿がもうあれば、二重に入れない", async () => {
		const { queryClient } = setup();
		const saved = [createdPost({ id: "old" as PostView["id"] })];
		const observer = new InfiniteQueryObserver(queryClient, {
			queryKey: queryKeys.posts.timeline(),
			queryFn: async () => ({ items: [...saved], nextCursor: null }),
			initialPageParam: undefined as string | undefined,
			getNextPageParam: () => undefined,
		});
		unsubscribes.push(observer.subscribe(() => {}));
		await vi.waitFor(() => expect(observer.getCurrentResult().isSuccess).toBe(true));

		const created = createdPost();
		saved.unshift(created);
		await observer.refetch();
		afterPostCreated(queryClient, created);

		expect(observer.getCurrentResult().data?.pages[0]?.items).toEqual([created, saved[1]]);
	});

	it("応答が前後しても、作った投稿をサーバーと同じ新しい順に並べる", () => {
		const { queryClient } = setup();
		const old = createdPost({ id: "old" as PostView["id"], createdAt: "2026-01-01T00:00:00.000Z" });
		const first = createdPost({
			id: "p1" as PostView["id"],
			createdAt: "2026-01-01T00:00:01.000Z",
		});
		const second = createdPost({
			id: "p2" as PostView["id"],
			createdAt: "2026-01-01T00:00:02.000Z",
		});
		queryClient.setQueryData(queryKeys.posts.timeline(), {
			pages: [{ items: [old], nextCursor: null }],
			pageParams: [undefined],
		});

		afterPostCreated(queryClient, second);
		afterPostCreated(queryClient, first);

		expect(
			queryClient
				.getQueryData<{ pages: { items: PostView[] }[] }>(queryKeys.posts.timeline())
				?.pages[0]?.items.map((post) => post.id),
		).toEqual(["p2", "p1", "old"]);
	});

	it("コメントなら、表示中の投稿のクエリをすべて取り直す", async () => {
		const { queryClient, cached } = setup();
		const timeline = await cached(queryKeys.posts.timeline(), { active: true });
		const comments = await cached(queryKeys.posts.comments("p1"), { active: true });

		await afterPostCreated(
			queryClient,
			createdPost({ parentPostId: "p1" as PostView["parentPostId"] }),
		);

		expect(timeline.refetched()).toBe(true);
		expect(comments.refetched()).toBe(true);
	});
});

describe("afterPostDeleted", () => {
	it("投稿のクエリをすべて古くするが、消した投稿の詳細とコメントは取り直さない", async () => {
		const { queryClient, cached } = setup();
		const detail = await cached(queryKeys.posts.detail("p1"), { active: true });
		const comments = await cached(queryKeys.posts.comments("p1"), { active: true });
		const timeline = await cached(queryKeys.posts.timeline(), { active: true });
		const otherDetail = await cached(queryKeys.posts.detail("p2"), { active: true });

		await afterPostDeleted(queryClient, "p1");

		expect(detail.invalidated()).toBe(true);
		expect(detail.refetched()).toBe(false);
		expect(comments.invalidated()).toBe(true);
		expect(comments.refetched()).toBe(false);
		expect(timeline.refetched()).toBe(true);
		expect(otherDetail.refetched()).toBe(true);
	});

	it("消した投稿と同じ ID のユーザーの投稿一覧は取り直す", async () => {
		const { queryClient, cached } = setup();
		const userPosts = await cached(queryKeys.posts.user("p1"), { active: true });

		await afterPostDeleted(queryClient, "p1");

		expect(userPosts.refetched()).toBe(true);
	});
});

describe("afterUsersChanged", () => {
	it("フォロー・ユーザー・投稿のクエリを古くし、表示中のものを取り直す", async () => {
		const { queryClient, cached } = setup();
		const followers = await cached(queryKeys.follows.followers("u1"), { active: true });
		const profile = await cached(queryKeys.users.profile("u1"), { active: true });
		const timeline = await cached(queryKeys.posts.timeline(), { active: true });

		await afterUsersChanged(queryClient);

		expect(followers.refetched()).toBe(true);
		expect(profile.refetched()).toBe(true);
		expect(timeline.refetched()).toBe(true);
	});
});

describe("afterUserRegistered", () => {
	it("表示していないログイン中のユーザーのクエリも取り直す。投稿には触らない", async () => {
		const { queryClient, cached } = setup();
		const current = await cached(queryKeys.users.current(), { active: false });
		const timeline = await cached(queryKeys.posts.timeline(), { active: true });

		await afterUserRegistered(queryClient);

		expect(current.refetched()).toBe(true);
		expect(timeline.invalidated()).toBe(false);
	});
});

describe("afterPostLiked", () => {
	const listed = (id: string, values: Partial<PostView> = {}) => {
		return { id, isLiked: false, likeCount: 2, ...values } as PostView;
	};
	const pagesOf = (...pages: PostView[][]) => {
		return {
			pageParams: pages.map((_, index) => (index === 0 ? undefined : `c${index}`)),
			pages: pages.map((items) => ({ items, nextCursor: null })),
		};
	};

	it("その投稿だけを、読み込んだすべての一覧と詳細でいいね済みにし、数を 1 増やす。取り直さない", async () => {
		const { queryClient } = setup();
		const fetches = vi.fn();
		queryClient.setQueryData(
			queryKeys.posts.timeline(),
			pagesOf([listed("a"), listed("b")], [listed("c"), listed("target")]),
		);
		queryClient.setQueryData(queryKeys.posts.user("u1"), pagesOf([listed("target")]));
		queryClient.setQueryData(queryKeys.posts.detail("target"), listed("target"));
		queryClient.setQueryData(queryKeys.posts.detail("missing"), null);
		queryClient.getQueryCache().subscribe((event) => {
			if (event.type === "updated" && event.action.type === "fetch") fetches();
		});

		afterPostLiked(queryClient, "target", true);

		const timeline = queryClient.getQueryData<ReturnType<typeof pagesOf>>(
			queryKeys.posts.timeline(),
		);
		expect(timeline?.pages.flatMap((page) => page.items)).toEqual([
			listed("a"),
			listed("b"),
			listed("c"),
			listed("target", { isLiked: true, likeCount: 3 }),
		]);
		expect(
			queryClient.getQueryData<ReturnType<typeof pagesOf>>(queryKeys.posts.user("u1"))?.pages[0]
				?.items,
		).toEqual([listed("target", { isLiked: true, likeCount: 3 })]);
		expect(queryClient.getQueryData(queryKeys.posts.detail("target"))).toEqual(
			listed("target", { isLiked: true, likeCount: 3 }),
		);
		expect(queryClient.getQueryData(queryKeys.posts.detail("missing"))).toBeNull();
		expect(fetches).not.toHaveBeenCalled();
	});

	it("一覧でも詳細でもない形のデータは、投稿のキーの下にあっても書き換えない", () => {
		const { queryClient } = setup();
		const lookalike = listed("target");
		const brokenPages = { pages: "not-array" };
		const pagesWithoutItems = { pages: [{ cursor: null }] };
		queryClient.setQueryData(["posts", "stats", "target"], lookalike);
		queryClient.setQueryData(queryKeys.posts.search("a"), brokenPages);
		queryClient.setQueryData(queryKeys.posts.user("u1"), pagesWithoutItems);
		queryClient.setQueryData(queryKeys.posts.detail("other"), listed("other"));

		afterPostLiked(queryClient, "target", true);

		expect(queryClient.getQueryData(["posts", "stats", "target"])).toBe(lookalike);
		expect(queryClient.getQueryData(queryKeys.posts.search("a"))).toBe(brokenPages);
		expect(queryClient.getQueryData(queryKeys.posts.user("u1"))).toBe(pagesWithoutItems);
		expect(queryClient.getQueryData(queryKeys.posts.detail("other"))).toEqual(listed("other"));
	});

	it("取り消すと数を 1 減らす。すでにその状態なら数を変えない", () => {
		const { queryClient } = setup();
		queryClient.setQueryData(
			queryKeys.posts.timeline(),
			pagesOf([listed("liked", { isLiked: true }), listed("plain")]),
		);

		afterPostLiked(queryClient, "liked", false);
		afterPostLiked(queryClient, "plain", false);

		expect(
			queryClient.getQueryData<ReturnType<typeof pagesOf>>(queryKeys.posts.timeline())?.pages[0]
				?.items,
		).toEqual([listed("liked", { isLiked: false, likeCount: 1 }), listed("plain")]);
	});
});
