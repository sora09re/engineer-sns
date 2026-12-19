import { createFileRoute } from "@tanstack/solid-router";

import { followeesQuery, followersQuery, userProfileDetail } from "@/entities/user";
import { FollowsPage, type FollowsTab } from "@/pages/follows";
import { pageTitle } from "@/shared/lib";

export const Route = createFileRoute("/_authed/profile/$userId/follows")({
	validateSearch: (search: Record<string, unknown>): { tab: FollowsTab } => {
		return { tab: search.tab === "followees" ? "followees" : "followers" };
	},
	head: () => pageTitle("フォロー"),
	loader: async ({ context, params }) => {
		await Promise.all([
			userProfileDetail.load(context.queryClient, params.userId),
			context.queryClient.ensureInfiniteQueryData(followersQuery(params.userId)),
			context.queryClient.ensureInfiniteQueryData(followeesQuery(params.userId)),
		]);
	},
	component: RouteComponent,
});

function RouteComponent() {
	const params = Route.useParams();
	const search = Route.useSearch();
	const navigate = Route.useNavigate();
	return (
		<FollowsPage
			userId={params().userId}
			tab={search().tab}
			onTabChange={(next) => {
				void navigate({ search: { tab: next }, replace: true });
			}}
		/>
	);
}
