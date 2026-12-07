import type { QueryClient } from "@tanstack/solid-query";
import { createRootRouteWithContext, HeadContent, Outlet } from "@tanstack/solid-router";

import { NotFoundView } from "@/shared/ui";

export interface RouterContext {
	queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<RouterContext>()({
	head: () => ({
		meta: [{ title: "Engineer-SNS" }],
	}),
	component: RootComponent,
	notFoundComponent: NotFoundView,
});

function RootComponent() {
	return (
		<>
			<HeadContent />
			<Outlet />
		</>
	);
}
