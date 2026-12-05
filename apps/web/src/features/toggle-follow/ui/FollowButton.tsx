import { Button } from "@mantine/core";
import { useHover } from "@mantine/hooks";

import type { UserView } from "@/shared/api";

import { notifyMutation } from "@/shared/lib";

import { useToggleFollow } from "../api/useToggleFollow";

import classes from "./FollowButton.module.css";

interface FollowButtonProps {
	user: Pick<UserView, "id" | "relation">;
}

export const FollowButton = ({ user }: FollowButtonProps) => {
	const { hovered, ref } = useHover<HTMLButtonElement>();
	const toggleFollow = useToggleFollow();

	if (user.relation !== "following" && user.relation !== "notFollowing") {
		return null;
	}

	const follow = user.relation === "notFollowing";
	const label = follow ? "フォロー" : hovered ? "フォロー解除" : "フォロー中";

	return (
		<Button
			ref={ref}
			variant={follow ? "filled" : "outline"}
			color={follow ? undefined : "dark"}
			className={follow ? undefined : classes.unfollow}
			loading={toggleFollow.isPending}
			onClick={() => {
				void notifyMutation(
					toggleFollow,
					{ follow, userId: user.id },
					{ label: follow ? "フォロー" : "フォロー解除", report: "failure" },
				);
			}}
		>
			{label}
		</Button>
	);
};
