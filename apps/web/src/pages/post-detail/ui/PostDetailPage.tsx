import { Space } from "@mantine/core";
import { useSuspenseQuery } from "@tanstack/react-query";

import { commentsQuery, postDetail } from "@/entities/post";
import { NewPostForm } from "@/features/create-post";
import { useGoBack } from "@/shared/lib";
import { PreviousPageHeader } from "@/shared/ui";
import { Post } from "@/widgets/post-card";

interface PostDetailPageProps {
	postId: string;
}

export const PostDetailPage = ({ postId }: PostDetailPageProps) => {
	const post = postDetail.useData(postId);
	const { data: comments } = useSuspenseQuery(commentsQuery(postId));
	const goBack = useGoBack();

	return (
		<>
			<PreviousPageHeader />
			<Post post={post} onDeleted={goBack} />
			<Space h="md" />
			<NewPostForm parentPostId={postId} />
			{comments.items.map((comment) => {
				return <Post key={comment.id} post={comment} />;
			})}
		</>
	);
};
