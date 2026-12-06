import type { Page } from "../application/ports";
import type { PostView } from "../application/post-view";
import type { UserView } from "../application/user-view";
import type { User } from "../domain/user";
import { encodeCursor } from "./middleware/query";

const toUserResponse = (user: User) => {
	return {
		id: user.id,
		name: user.name,
		username: user.username,
		bio: user.bio,
		location: user.location,
		website: user.website,
		profileImageUrl: user.profileImageUrl,
	};
};

export const toLoginUserResponse = (user: User) => {
	return { ...toUserResponse(user), email: user.email };
};

export const toPostResponse = ({ post, author, ...view }: PostView) => {
	return {
		id: post.id,
		content: post.content,
		createdAt: post.createdAt,
		parentPostId: post.parentPostId,
		author: toUserResponse(author),
		...view,
	};
};

export const toPostPageResponse = (page: Page<PostView>) => {
	return {
		items: page.items.map(toPostResponse),
		nextCursor: page.nextCursor && encodeCursor(page.nextCursor),
	};
};

export const toUserViewResponse = <View extends UserView>({ user, ...view }: View) => {
	return { ...toUserResponse(user), ...view };
};

export const toUserPageResponse = <C>(page: Page<UserView, C>, encode: (cursor: C) => string) => {
	return {
		items: page.items.map((view) => toUserViewResponse(view)),
		nextCursor: page.nextCursor && encode(page.nextCursor),
	};
};
