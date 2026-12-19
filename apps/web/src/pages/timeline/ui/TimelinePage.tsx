import { useInfiniteQuery } from "@tanstack/solid-query";
import { For } from "solid-js";

import { NewPostForm, usePendingPosts } from "@/features/create-post";
import { timelinePostsQuery } from "@/entities/post";
import { useCurrentUser } from "@/entities/user";
import { NextPageSentinel } from "@/shared/ui";
import { PendingPost, Post } from "@/widgets/post-card";

export const TimelinePage = () => {
	const timeline = useInfiniteQuery(() => timelinePostsQuery());
	const currentUser = useCurrentUser();
	const pendingPosts = usePendingPosts();

	return (
		<>
			<NewPostForm />
			<For each={pendingPosts()} keyed={(pending) => pending.mutationId}>
				{(pending) => {
					return (
						<PendingPost
							post={{
								author: currentUser(),
								content: pending().content,
								createdAt: new Date(pending().submittedAt).toISOString(),
							}}
						/>
					);
				}}
			</For>
			<For each={timeline.data}>{(post) => <Post post={post} />}</For>
			<NextPageSentinel query={timeline} />
		</>
	);
};
