import { IconMessageCircle2, IconThumbUp } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";

import type { PostView } from "@/shared/api";
import { notifyMutation } from "@/shared/lib";
import { Tooltip } from "@/shared/ui";

import { useToggleLike } from "../api/useToggleLike";

interface PostActionsButtonGroupProps {
	post: PostView;
}

export const PostActionsButtonGroup = ({ post }: PostActionsButtonGroupProps) => {
	const toggleLike = useToggleLike();

	const isLikedByCurrentUser = toggleLike.isPending ? toggleLike.variables.like : post.isLiked;
	const likeCount =
		post.likeCount + (isLikedByCurrentUser === post.isLiked ? 0 : isLikedByCurrentUser ? 1 : -1);

	const likeLabel = isLikedByCurrentUser ? "いいねを取り消す" : "いいね";

	const handleLikeClick = () => {
		if (toggleLike.isPending) {
			return;
		}
		const variables = { like: !isLikedByCurrentUser, postId: post.id };
		void notifyMutation(toggleLike, variables, { label: "いいね", report: "failure" });
	};

	return (
		<div className="flex items-center gap-10">
			<Tooltip label="コメント" position="bottom">
				<Link
					to="/posts/$postId"
					params={{ postId: post.id }}
					aria-label="コメント"
					className="flex items-center gap-3 text-bright hover:text-blue-6"
				>
					<IconMessageCircle2 size="1.2rem" />
					<span>{post.commentCount}</span>
				</Link>
			</Tooltip>
			<Tooltip label={likeLabel} position="bottom">
				<button
					type="button"
					aria-label={likeLabel}
					aria-pressed={isLikedByCurrentUser}
					className={`flex cursor-pointer items-center gap-3 hover:text-green-7 ${isLikedByCurrentUser ? "text-green-7" : "text-bright"}`}
					onClick={handleLikeClick}
				>
					<IconThumbUp size="1.2rem" />
					<span>{likeCount}</span>
				</button>
			</Tooltip>
		</div>
	);
};
