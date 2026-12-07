import { useInfiniteQuery } from "@tanstack/solid-query";
import { For, Show } from "solid-js";

import { followeesQuery, followersQuery, userProfileDetail } from "@/entities/user";
import { NextPageSentinel, Tabs } from "@/shared/ui";
import { UserItem } from "@/widgets/user-card";

export type FollowsTab = "followers" | "followees";

interface FollowsPageProps {
	userId: string;
	tab: FollowsTab;
	onTabChange: (tab: FollowsTab) => void;
}

export const FollowsPage = (props: FollowsPageProps) => {
	const profile = userProfileDetail.useData(() => props.userId);
	const followers = useInfiniteQuery(() => followersQuery(props.userId));
	const followees = useInfiniteQuery(() => followeesQuery(props.userId));

	return (
		<Show when={profile()}>
			<div class="p-4">
				<Tabs
					value={props.tab}
					onChange={props.onTabChange}
					tabs={[
						{
							value: "followers",
							label: "フォロワー",
							panel: () => (
								<>
									<For each={followers.data}>{(user) => <UserItem user={user} />}</For>
									<NextPageSentinel query={followers} />
								</>
							),
						},
						{
							value: "followees",
							label: "フォロー中",
							panel: () => (
								<>
									<For each={followees.data}>{(user) => <UserItem user={user} />}</For>
									<NextPageSentinel query={followees} />
								</>
							),
						},
					]}
				/>
			</div>
		</Show>
	);
};
