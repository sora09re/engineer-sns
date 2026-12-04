import { useSuspenseInfiniteQuery } from "@tanstack/react-query";

import { NewPostForm } from "@/features/create-post";
import { timelinePostsQuery } from "@/entities/post";
import { NextPageSentinel } from "@/shared/ui";
import { Post } from "@/widgets/post-card";

export const TimelinePage = () => {
	const timeline = useSuspenseInfiniteQuery(timelinePostsQuery());

	return (
		<>
			<NewPostForm />
			{timeline.data.map((post) => {
				return <Post key={post.id} post={post} />;
			})}
			<NextPageSentinel query={timeline} />
		</>
	);
};
