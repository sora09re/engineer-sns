import { createSignal, Show } from "solid-js";

import type { UserView } from "@/shared/api";
import { notifyMutation } from "@/shared/lib";
import { Button } from "@/shared/ui";

import { useToggleFollow } from "../api/useToggleFollow";

interface FollowButtonProps {
	user: Pick<UserView, "id" | "relation">;
}

export const FollowButton = (props: FollowButtonProps) => {
	const [hovered, setHovered] = createSignal(false);
	const toggleFollow = useToggleFollow();

	const relation = () => props.user.relation;
	const follow = () => relation() === "notFollowing";
	const label = () => (follow() ? "フォロー" : hovered() ? "フォロー解除" : "フォロー中");

	return (
		<Show when={relation() === "following" || relation() === "notFollowing"}>
			<Button
				variant={follow() ? "filled" : "dark-outline"}
				class={
					follow()
						? undefined
						: "hover:not-disabled:border-danger hover:not-disabled:bg-body hover:not-disabled:text-danger"
				}
				loading={toggleFollow.isPending}
				onMouseEnter={() => setHovered(true)}
				onMouseLeave={() => setHovered(false)}
				onClick={() => {
					void notifyMutation(
						toggleFollow,
						{ follow: follow(), userId: props.user.id },
						{ label: follow() ? "フォロー" : "フォロー解除", report: "failure" },
					);
				}}
			>
				{label()}
			</Button>
		</Show>
	);
};
