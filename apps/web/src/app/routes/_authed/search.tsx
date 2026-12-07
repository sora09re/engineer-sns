import { createFileRoute } from "@tanstack/solid-router";

import { SearchPage, type SearchTab } from "@/pages/search";
import { pageTitle } from "@/shared/lib";

export const Route = createFileRoute("/_authed/search")({
	validateSearch: (search: Record<string, unknown>): { q?: string; tab?: "user" } => {
		return {
			q: typeof search.q === "string" && search.q !== "" ? search.q : undefined,
			tab: search.tab === "user" ? "user" : undefined,
		};
	},
	head: () => pageTitle("検索"),
	component: RouteComponent,
});

function RouteComponent() {
	const search = Route.useSearch();
	const navigate = Route.useNavigate();
	const update = (next: { keyword?: string; tab?: SearchTab }) => {
		void navigate({
			search: (prev) => {
				const keyword = next.keyword ?? prev.q ?? "";
				const nextTab = next.tab ?? prev.tab ?? "post";
				return {
					q: keyword === "" ? undefined : keyword,
					tab: nextTab === "user" ? "user" : undefined,
				};
			},
			replace: true,
		});
	};
	return (
		<SearchPage
			keyword={search().q ?? ""}
			tab={search().tab ?? "post"}
			onKeywordChange={(keyword) => update({ keyword })}
			onTabChange={(next) => update({ tab: next })}
		/>
	);
}
