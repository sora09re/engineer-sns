import type { PostSummary } from "../application/post-summary";
import type { UserView } from "../application/user-view";
import type { User } from "../domain/user";

const toUserResponse = ({ email: _email, ...user }: User) => {
	return user;
};

export const toPostResponse = ({ post, author, ...summary }: PostSummary) => {
	return {
		id: post.id,
		content: post.content,
		createdAt: post.createdAt,
		parentPostId: post.parentPostId,
		author: toUserResponse(author),
		...summary,
	};
};

export const toUserViewResponse = <View extends UserView>({ user, ...view }: View) => {
	return { ...toUserResponse(user), ...view };
};
