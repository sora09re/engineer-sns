import { useSuspenseQuery } from "@tanstack/react-query";

import { NewPostForm } from "@/features/create-post";
import { timelinePostsQuery } from "@/entities/post";
import { Post } from "@/widgets/post-card";

export const TimelinePage = () => {
	const { data: posts } = useSuspenseQuery(timelinePostsQuery());

	return (
		<>
			<NewPostForm />
			{posts.items.map((post) => {
				return <Post key={post.id} post={post} />;
			})}
		</>
	);
};
