import { useSuspenseInfiniteQuery } from "@tanstack/react-query";

import { followeesQuery, followersQuery, userProfileDetail } from "@/entities/user";
import { NextPageSentinel, Tabs } from "@/shared/ui";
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
		<div className="p-4">
			<Tabs
				value={tab}
				onChange={onTabChange}
				tabs={[
					{
						value: "followers",
						label: "フォロワー",
						panel: (
							<>
								{followers.data.map((user) => {
									return <UserItem key={user.id} user={user} />;
								})}
								<NextPageSentinel query={followers} />
							</>
						),
					},
					{
						value: "followees",
						label: "フォロー中",
						panel: (
							<>
								{followees.data.map((user) => {
									return <UserItem key={user.id} user={user} />;
								})}
								<NextPageSentinel query={followees} />
							</>
						),
					},
				]}
			/>
		</div>
	);
};
