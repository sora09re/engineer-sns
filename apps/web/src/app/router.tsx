import { notifications } from "@mantine/notifications";
import { QueryCache, QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";

import { errorNotification } from "@/shared/lib";
import { CenteredLoader, ErrorView } from "@/shared/ui";

import { routeTree } from "./routeTree.gen";

export const queryClient = new QueryClient({
	defaultOptions: {
		queries: {
			staleTime: 30_000,
		},
	},
	queryCache: new QueryCache({
		onError: () => {
			notifications.show({
				id: "query-error",
				...errorNotification("データの取得に失敗しました。"),
			});
		},
	}),
});

export const router = createRouter({
	routeTree,
	context: { queryClient },
	defaultPreload: "intent",
	defaultPreloadStaleTime: 0,
	defaultPendingComponent: CenteredLoader,
	defaultErrorComponent: ErrorView,
	scrollRestoration: true,
});

declare module "@tanstack/react-router" {
	interface Register {
		router: typeof router;
	}
}
