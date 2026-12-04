import { api, defineDetailQuery, jsonQuery, queryKeys } from "@/shared/api";

export const currentUserQuery = () => {
	return jsonQuery(queryKeys.users.current(), () => api.api.me.$get());
};

export const userProfileDetail = defineDetailQuery({
	queryKey: queryKeys.users.profile,
	request: (userId) => api.api.users[":userId"].$get({ param: { userId } }),
});

export const searchUsersQuery = (keyword: string) => {
	return jsonQuery(queryKeys.users.search(keyword), () => {
		return api.api.users.search.$get({ query: { q: keyword } });
	});
};

export const followersQuery = (userId: string) => {
	return jsonQuery(queryKeys.follows.followers(userId), () => {
		return api.api.users[":userId"].followers.$get({ param: { userId } });
	});
};

export const followeesQuery = (userId: string) => {
	return jsonQuery(queryKeys.follows.followees(userId), () => {
		return api.api.users[":userId"].followees.$get({ param: { userId } });
	});
};
