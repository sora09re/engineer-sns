import { api, defineDetailQuery, jsonQuery, queryKeys } from "@/shared/api";

export const timelinePostsQuery = () => {
	return jsonQuery(queryKeys.posts.timeline(), () => api.api.posts.timeline.$get({ query: {} }));
};

export const postDetail = defineDetailQuery({
	queryKey: queryKeys.posts.detail,
	request: (postId) => api.api.posts[":postId"].$get({ param: { postId } }),
});

export const commentsQuery = (postId: string) => {
	return jsonQuery(queryKeys.posts.comments(postId), () => {
		return api.api.posts[":postId"].comments.$get({ param: { postId }, query: {} });
	});
};

export const userPostsQuery = (userId: string) => {
	return jsonQuery(queryKeys.posts.user(userId), () => {
		return api.api.users[":userId"].posts.$get({ param: { userId }, query: {} });
	});
};

export const searchPostsQuery = (keyword: string) => {
	return jsonQuery(queryKeys.posts.search(keyword), () => {
		return api.api.posts.search.$get({ query: { q: keyword } });
	});
};
