import { Link } from "@tanstack/solid-router";
import { For } from "solid-js";

import type { UserProfile } from "@/shared/api";

interface ProfileStatsProps {
	user: UserProfile;
}

const stats = [
	{ label: "フォロー中", count: "followeeCount", tab: "followees" },
	{ label: "フォロワー", count: "followerCount", tab: "followers" },
] as const;

export const ProfileStats = (props: ProfileStatsProps) => {
	return (
		<div class="my-4 flex justify-center gap-[30px]">
			<For each={stats}>
				{(stat) => {
					return (
						<Link
							to="/profile/$userId/follows"
							params={{ userId: props.user.id }}
							search={{ tab: stat.tab }}
							class="text-center"
						>
							<span class="block text-lg leading-[1.55] font-medium">{props.user[stat.count]}</span>
							<span class="block text-sm leading-[1.55] text-dimmed">{stat.label}</span>
						</Link>
					);
				}}
			</For>
		</div>
	);
};
