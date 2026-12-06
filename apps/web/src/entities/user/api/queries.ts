import { api, defineDetailQuery, infiniteJsonQuery, jsonQuery, queryKeys } from "@/shared/api";

export const currentUserQuery = () => {
	return jsonQuery(queryKeys.users.current(), () => api.api.me.$get());
};

export const userProfileDetail = defineDetailQuery({
	queryKey: queryKeys.users.profile,
	request: (userId) => api.api.users[":userId"].$get({ param: { userId } }),
});

export const searchUsersQuery = (keyword: string) => {
	return infiniteJsonQuery(queryKeys.users.search(keyword), (cursor) => {
		return api.api.users.search.$get({ query: { q: keyword, cursor } });
	});
};

export const followersQuery = (userId: string) => {
	return infiniteJsonQuery(queryKeys.follows.followers(userId), (cursor) => {
		return api.api.users[":userId"].followers.$get({ param: { userId }, query: { cursor } });
	});
};

export const followeesQuery = (userId: string) => {
	return infiniteJsonQuery(queryKeys.follows.followees(userId), (cursor) => {
		return api.api.users[":userId"].followees.$get({ param: { userId }, query: { cursor } });
	});
};
