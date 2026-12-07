import { useState } from "react";

import type { UserView } from "@/shared/api";
import { notifyMutation } from "@/shared/lib";
import { Button } from "@/shared/ui";

import { useToggleFollow } from "../api/useToggleFollow";

interface FollowButtonProps {
	user: Pick<UserView, "id" | "relation">;
}

export const FollowButton = ({ user }: FollowButtonProps) => {
	const [hovered, setHovered] = useState(false);
	const toggleFollow = useToggleFollow();

	if (user.relation !== "following" && user.relation !== "notFollowing") {
		return null;
	}

	const follow = user.relation === "notFollowing";
	const label = follow ? "フォロー" : hovered ? "フォロー解除" : "フォロー中";

	return (
		<Button
			variant={follow ? "filled" : "dark-outline"}
			className={
				follow
					? undefined
					: "hover:not-disabled:border-danger hover:not-disabled:bg-body hover:not-disabled:text-danger"
			}
			loading={toggleFollow.isPending}
			onMouseEnter={() => setHovered(true)}
			onMouseLeave={() => setHovered(false)}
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
