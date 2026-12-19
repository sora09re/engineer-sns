import type { PostView } from "@/shared/api";

export const makePost = (overrides: Partial<PostView> = {}): PostView => {
	return {
		id: "00000000-0000-0000-0000-000000000001" as PostView["id"],
		commentCount: 0,
		likeCount: 0,
		isLiked: false,
		canDelete: false,
		content: "投稿",
		createdAt: "2026-01-01T00:00:00Z",
		parentPostId: null,
		author: {
			id: "00000000-0000-0000-0000-000000000002" as PostView["author"]["id"],
			bio: null,
			location: null,
			name: "Alice",
			profileImageUrl: null,
			username: "alice",
			website: null,
		},
		...overrides,
	};
};
