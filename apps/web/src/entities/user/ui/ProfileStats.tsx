import { Link } from "@tanstack/react-router";

import type { UserProfile } from "@/shared/api";

interface ProfileStatsProps {
	user: UserProfile;
}

export const ProfileStats = ({ user }: ProfileStatsProps) => {
	const stats = [
		{ label: "フォロー中", value: user.followeeCount, tab: "followees" },
		{ label: "フォロワー", value: user.followerCount, tab: "followers" },
	] as const;

	return (
		<div className="my-4 flex justify-center gap-[30px]">
			{stats.map((stat) => {
				return (
					<Link
						key={stat.label}
						to="/profile/$userId/follows"
						params={{ userId: user.id }}
						search={{ tab: stat.tab }}
						className="text-center"
					>
						<span className="block text-lg font-medium">{stat.value}</span>
						<span className="block text-sm text-dimmed">{stat.label}</span>
					</Link>
				);
			})}
		</div>
	);
};
