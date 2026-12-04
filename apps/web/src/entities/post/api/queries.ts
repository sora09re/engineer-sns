import { api, defineDetailQuery, infiniteJsonQuery, queryKeys } from "@/shared/api";

export const timelinePostsQuery = () => {
	return infiniteJsonQuery(queryKeys.posts.timeline(), (cursor) => {
		return api.api.posts.timeline.$get({ query: { cursor } });
	});
};

export const postDetail = defineDetailQuery({
	queryKey: queryKeys.posts.detail,
	request: (postId) => api.api.posts[":postId"].$get({ param: { postId } }),
});

export const commentsQuery = (postId: string) => {
	return infiniteJsonQuery(queryKeys.posts.comments(postId), (cursor) => {
		return api.api.posts[":postId"].comments.$get({ param: { postId }, query: { cursor } });
	});
};

export const userPostsQuery = (userId: string) => {
	return infiniteJsonQuery(queryKeys.posts.user(userId), (cursor) => {
		return api.api.users[":userId"].posts.$get({ param: { userId }, query: { cursor } });
	});
};

export const searchPostsQuery = (keyword: string) => {
	return infiniteJsonQuery(queryKeys.posts.search(keyword), (cursor) => {
		return api.api.posts.search.$get({ query: { q: keyword, cursor } });
	});
};
