import { useNavigate } from "@tanstack/react-router";

import { isCardClick } from "@/shared/lib";
import { PostActionMenu } from "./PostActionMenu";
import { PostActionsButtonGroup } from "./PostActionsButtonGroup";
import { PostBody } from "./PostBody";
import type { PostView } from "@/shared/api";

interface PostProps {
	post: PostView;
	onDeleted?: () => void;
}

export const Post = ({ post, onDeleted }: PostProps) => {
	const navigate = useNavigate();

	return (
		<article
			className="relative w-full cursor-pointer border-b border-border p-4"
			onClick={(event) => {
				if (isCardClick(event)) {
					void navigate({ to: "/posts/$postId", params: { postId: post.id } });
				}
			}}
		>
			{post.canDelete && <PostActionMenu postId={post.id} onDeleted={onDeleted} />}
			<PostBody post={post} footer={<PostActionsButtonGroup post={post} />} />
		</article>
	);
};
