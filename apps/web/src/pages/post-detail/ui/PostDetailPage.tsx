import { useInfiniteQuery } from "@tanstack/solid-query";
import { For } from "solid-js";

import { commentsQuery, postDetail } from "@/entities/post";
import { NewPostForm } from "@/features/create-post";
import { useGoBack } from "@/shared/lib";
import { NextPageSentinel, PreviousPageHeader } from "@/shared/ui";
import { Post } from "@/widgets/post-card";

interface PostDetailPageProps {
	postId: string;
}

export const PostDetailPage = (props: PostDetailPageProps) => {
	const post = postDetail.useData(() => props.postId);
	const comments = useInfiniteQuery(() => commentsQuery(props.postId));
	const goBack = useGoBack();

	return (
		<>
			<PreviousPageHeader />
			<Post post={post()} onDeleted={goBack} />
			<div class="h-4" />
			<NewPostForm parentPostId={props.postId} />
			<For each={comments.data}>{(comment) => <Post post={comment} />}</For>
			<NextPageSentinel query={comments} />
		</>
	);
};
