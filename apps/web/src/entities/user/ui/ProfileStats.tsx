import { Group, Text } from "@mantine/core";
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
		<Group my="md" justify="center" gap={30}>
			{stats.map((stat) => {
				return (
					<Link
						key={stat.label}
						to="/profile/$userId/follows"
						params={{ userId: user.id }}
						search={{ tab: stat.tab }}
						style={{ color: "inherit", textDecoration: "none" }}
					>
						<Text ta="center" fz="lg" fw={500}>
							{stat.value}
						</Text>
						<Text ta="center" fz="sm" c="dimmed">
							{stat.label}
						</Text>
					</Link>
				);
			})}
		</Group>
	);
};
