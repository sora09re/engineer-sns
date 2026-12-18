import type { InfiniteData, QueryClient } from "@tanstack/react-query";

import type { PostView } from "./http";

const posts = ["posts"] as const;
const users = ["users"] as const;
const follows = ["follows"] as const;

export const queryKeys = {
	posts: {
		all: posts,
		timeline: () => [...posts, "timeline"] as const,
		detail: (postId: string) => [...posts, "detail", postId] as const,
		comments: (postId: string) => [...posts, "comments", postId] as const,
		user: (userId: string) => [...posts, "user", userId] as const,
		search: (keyword: string) => [...posts, "search", keyword] as const,
	},
	users: {
		all: users,
		current: () => [...users, "current"] as const,
		profile: (userId: string) => [...users, "profile", userId] as const,
		search: (keyword: string) => [...users, "search", keyword] as const,
	},
	follows: {
		all: follows,
		followers: (userId: string) => [...follows, "followers", userId] as const,
		followees: (userId: string) => [...follows, "followees", userId] as const,
	},
};

const sameKey = (a: readonly unknown[], b: readonly unknown[]) => {
	return a.length === b.length && a.every((part, index) => part === b[index]);
};

export const afterPostsChanged = (queryClient: QueryClient) => {
	return queryClient.invalidateQueries({ queryKey: queryKeys.posts.all });
};

const isNewer = (a: PostView, b: PostView) => {
	return a.createdAt > b.createdAt || (a.createdAt === b.createdAt && a.id > b.id);
};

export const afterPostCreated = (queryClient: QueryClient, created: PostView) => {
	if (created.parentPostId !== null) {
		return afterPostsChanged(queryClient);
	}
	const timeline = queryKeys.posts.timeline();
	if (queryClient.isFetching({ queryKey: timeline }) > 0) {
		void queryClient.refetchQueries({ queryKey: timeline });
	}
	queryClient.setQueryData<PostPages>(timeline, (old) => {
		const [first, ...rest] = old?.pages ?? [];
		if (!old || !first) {
			return old;
		}
		if (old.pages.some((page) => page.items.some((item) => item.id === created.id))) {
			return old;
		}
		const index = first.items.findIndex((item) => !isNewer(item, created));
		const at = index === -1 ? first.items.length : index;
		const items = [...first.items.slice(0, at), created, ...first.items.slice(at)];
		return { ...old, pages: [{ ...first, items }, ...rest] };
	});
	void queryClient.invalidateQueries({
		queryKey: queryKeys.posts.all,
		predicate: (query) => !sameKey(query.queryKey, timeline),
	});
};

type PostPages = InfiniteData<{ items: PostView[]; nextCursor: string | null }>;

const isPostPages = (data: unknown): data is PostPages => {
	if (typeof data !== "object" || data === null || !("pages" in data)) {
		return false;
	}
	const { pages } = data;
	return (
		Array.isArray(pages) &&
		pages.every(
			(page: unknown) =>
				typeof page === "object" && page !== null && "items" in page && Array.isArray(page.items),
		)
	);
};

export const afterPostLiked = (queryClient: QueryClient, postId: string, like: boolean) => {
	const patch = (post: PostView): PostView => {
		if (post.id !== postId || post.isLiked === like) {
			return post;
		}
		return { ...post, isLiked: like, likeCount: post.likeCount + (like ? 1 : -1) };
	};
	queryClient.setQueryData<PostView>(queryKeys.posts.detail(postId), (post) =>
		post ? patch(post) : post,
	);
	queryClient.setQueriesData(
		{ queryKey: queryKeys.posts.all, predicate: (query) => query.queryKey[1] !== "detail" },
		(data: unknown) => {
			if (!isPostPages(data)) {
				return data;
			}
			return {
				...data,
				pages: data.pages.map((page) => ({ ...page, items: page.items.map(patch) })),
			};
		},
	);
};

export const afterPostDeleted = async (queryClient: QueryClient, postId: string) => {
	const deleted = [queryKeys.posts.detail(postId), queryKeys.posts.comments(postId)];
	await queryClient.invalidateQueries({ queryKey: queryKeys.posts.all, refetchType: "none" });
	await queryClient.refetchQueries({
		queryKey: queryKeys.posts.all,
		type: "active",
		predicate: (query) => !deleted.some((key) => sameKey(key, query.queryKey)),
	});
};

export const afterUsersChanged = (queryClient: QueryClient) => {
	return Promise.all([
		queryClient.invalidateQueries({ queryKey: queryKeys.follows.all }),
		queryClient.invalidateQueries({ queryKey: queryKeys.users.all }),
		queryClient.invalidateQueries({ queryKey: queryKeys.posts.all }),
	]);
};

export const afterUserRegistered = (queryClient: QueryClient) => {
	return queryClient.invalidateQueries({ queryKey: queryKeys.users.all, refetchType: "all" });
};
