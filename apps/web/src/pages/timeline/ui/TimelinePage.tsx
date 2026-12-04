import { useSuspenseInfiniteQuery } from "@tanstack/react-query";

import { NewPostForm, usePendingPosts } from "@/features/create-post";
import { timelinePostsQuery } from "@/entities/post";
import { useCurrentUser } from "@/entities/user";
import { NextPageSentinel } from "@/shared/ui";
import { PendingPost, Post } from "@/widgets/post-card";

export const TimelinePage = () => {
	const timeline = useSuspenseInfiniteQuery(timelinePostsQuery());
	const currentUser = useCurrentUser();
	const pendingPosts = usePendingPosts();

	return (
		<>
			<NewPostForm />
			{pendingPosts.map(({ mutationId, content, submittedAt }) => {
				return (
					<PendingPost
						key={mutationId}
						post={{ author: currentUser, content, createdAt: new Date(submittedAt).toISOString() }}
					/>
				);
			})}
			{timeline.data.map((post) => {
				return <Post key={post.id} post={post} />;
			})}
			<NextPageSentinel query={timeline} />
		</>
	);
};
