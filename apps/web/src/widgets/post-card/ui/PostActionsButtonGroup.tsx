import { Group, Text, Tooltip, UnstyledButton } from "@mantine/core";
import { IconMessageCircle2, IconThumbUp } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";

import { useToggleLike } from "../api/useToggleLike";
import type { PostType } from "@/shared/api";

import { notifyMutation } from "@/shared/lib";

import classes from "./PostActionsButtonGroup.module.css";

interface PostActionsButtonGroupProps {
	post: PostType;
}

export const PostActionsButtonGroup = ({ post }: PostActionsButtonGroupProps) => {
	const toggleLike = useToggleLike();

	const isLikedByCurrentUser = toggleLike.isPending ? toggleLike.variables.like : post.isLiked;
	const likeCount =
		post.likeCount + (isLikedByCurrentUser === post.isLiked ? 0 : isLikedByCurrentUser ? 1 : -1);

	const handleLikeClick = () => {
		if (toggleLike.isPending) {
			return;
		}
		const variables = { like: !isLikedByCurrentUser, postId: post.id };
		void notifyMutation(toggleLike, variables, { label: "いいね", report: "failure" });
	};

	return (
		<Group align="center" gap={40}>
			<UnstyledButton
				renderRoot={(props) => {
					return <Link {...props} to="/posts/$postId" params={{ postId: post.id }} />;
				}}
				aria-label="コメント"
			>
				<Tooltip label="コメント" position="bottom" withArrow>
					<Group align="center" gap="sm" className={`${classes.action} ${classes.comments}`}>
						<IconMessageCircle2 size="1.2rem" />
						<Text>{post.commentCount}</Text>
					</Group>
				</Tooltip>
			</UnstyledButton>
			<UnstyledButton
				aria-label={!isLikedByCurrentUser ? "いいね" : "いいねを取り消す"}
				aria-pressed={isLikedByCurrentUser}
				onClick={() => {
					handleLikeClick();
				}}
			>
				<Tooltip
					label={!isLikedByCurrentUser ? "いいね" : "いいねを取り消す"}
					position="bottom"
					withArrow
				>
					<Group
						align="center"
						gap="sm"
						className={`${classes.action} ${classes.likes}`}
						data-liked={isLikedByCurrentUser || undefined}
					>
						<IconThumbUp size="1.2rem" />
						<Text>{likeCount}</Text>
					</Group>
				</Tooltip>
			</UnstyledButton>
		</Group>
	);
};
