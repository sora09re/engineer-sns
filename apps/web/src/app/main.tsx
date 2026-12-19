import "./styles.css";

import { render } from "@solidjs/web";
import { QueryClientProvider } from "@tanstack/solid-query";
import { RouterProvider } from "@tanstack/solid-router";

import { onSignedOut } from "@/entities/account";
import { Notifications, watchColorScheme } from "@/shared/lib";

import { queryClient, router } from "./router";

watchColorScheme();

onSignedOut(() => {
	queryClient.clear();
	void router.invalidate();
});

const rootElement = document.getElementById("root");
if (!rootElement) {
	throw new Error("#root が見つかりません。");
}

render(
	() => (
		<QueryClientProvider client={queryClient}>
			<Notifications />
			<RouterProvider router={router} />
		</QueryClientProvider>
	),
	rootElement,
);
