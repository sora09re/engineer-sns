import { Link } from "@tanstack/solid-router";

import type { PostView } from "@/shared/api";
import { notifyMutation } from "@/shared/lib";
import { IconMessageCircle, IconThumbUp, Tooltip } from "@/shared/ui";

import { useToggleLike } from "../api/useToggleLike";

interface PostActionsButtonGroupProps {
	post: PostView;
}

export const PostActionsButtonGroup = (props: PostActionsButtonGroupProps) => {
	const toggleLike = useToggleLike();

	const isLikedByCurrentUser = () => {
		const pending = toggleLike.isPending ? toggleLike.variables : undefined;
		return pending ? pending.like : props.post.isLiked;
	};
	const likeCount = () => {
		const liked = isLikedByCurrentUser();
		return props.post.likeCount + (liked === props.post.isLiked ? 0 : liked ? 1 : -1);
	};

	const likeLabel = () => (isLikedByCurrentUser() ? "いいねを取り消す" : "いいね");

	const handleLikeClick = () => {
		if (toggleLike.isPending) {
			return;
		}
		const variables = { like: !isLikedByCurrentUser(), postId: props.post.id };
		void notifyMutation(toggleLike, variables, { label: "いいね", report: "failure" });
	};

	return (
		<div class="flex items-center gap-10">
			<Tooltip label="コメント" position="bottom">
				<Link
					to="/posts/$postId"
					params={{ postId: props.post.id }}
					aria-label="コメント"
					class="flex items-center gap-3 text-bright hover:text-blue-6"
				>
					<IconMessageCircle size="1.2rem" />
					<span>{props.post.commentCount}</span>
				</Link>
			</Tooltip>
			<Tooltip label={likeLabel()} position="bottom">
				<button
					type="button"
					aria-label={likeLabel()}
					aria-pressed={isLikedByCurrentUser() ? "true" : "false"}
					class={[
						"flex cursor-pointer items-center gap-3 hover:text-green-7",
						isLikedByCurrentUser() ? "text-green-7" : "text-bright",
					]}
					onClick={handleLikeClick}
				>
					<IconThumbUp size="1.2rem" />
					<span>{likeCount()}</span>
				</button>
			</Tooltip>
		</div>
	);
};
