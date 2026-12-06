import { Box, Tabs } from "@mantine/core";
import { useSuspenseInfiniteQuery } from "@tanstack/react-query";

import { followeesQuery, followersQuery, userProfileDetail } from "@/entities/user";
import { NextPageSentinel } from "@/shared/ui";
import { UserItem } from "@/widgets/user-card";

export type FollowsTab = "followers" | "followees";

interface FollowsPageProps {
	userId: string;
	tab: FollowsTab;
	onTabChange: (tab: FollowsTab) => void;
}

export const FollowsPage = ({ userId, tab, onTabChange }: FollowsPageProps) => {
	userProfileDetail.useData(userId);
	const followers = useSuspenseInfiniteQuery(followersQuery(userId));
	const followees = useSuspenseInfiniteQuery(followeesQuery(userId));

	return (
		<Box p="md">
			<Tabs
				value={tab}
				onChange={(value) => {
					onTabChange(value === "followees" ? "followees" : "followers");
				}}
				mt="md"
			>
				<Tabs.List grow justify="center">
					<Tabs.Tab value="followers">フォロワー</Tabs.Tab>
					<Tabs.Tab value="followees">フォロー中</Tabs.Tab>
				</Tabs.List>
				<Tabs.Panel value="followers">
					{followers.data.map((user) => {
						return <UserItem key={user.id} user={user} />;
					})}
					<NextPageSentinel query={followers} />
				</Tabs.Panel>
				<Tabs.Panel value="followees">
					{followees.data.map((user) => {
						return <UserItem key={user.id} user={user} />;
					})}
					<NextPageSentinel query={followees} />
				</Tabs.Panel>
			</Tabs>
		</Box>
	);
};
