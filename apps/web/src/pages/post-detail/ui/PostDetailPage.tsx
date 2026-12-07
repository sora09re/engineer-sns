import { useSuspenseInfiniteQuery } from "@tanstack/react-query";

import { commentsQuery, postDetail } from "@/entities/post";
import { NewPostForm } from "@/features/create-post";
import { useGoBack } from "@/shared/lib";
import { NextPageSentinel, PreviousPageHeader } from "@/shared/ui";
import { Post } from "@/widgets/post-card";

interface PostDetailPageProps {
	postId: string;
}

export const PostDetailPage = ({ postId }: PostDetailPageProps) => {
	const post = postDetail.useData(postId);
	const comments = useSuspenseInfiniteQuery(commentsQuery(postId));
	const goBack = useGoBack();

	return (
		<>
			<PreviousPageHeader />
			<Post post={post} onDeleted={goBack} />
			<div className="h-4" />
			<NewPostForm parentPostId={postId} />
			{comments.data.map((comment) => {
				return <Post key={comment.id} post={comment} />;
			})}
			<NextPageSentinel query={comments} />
		</>
	);
};
