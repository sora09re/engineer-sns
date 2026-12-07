import "./styles.css";

import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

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

createRoot(rootElement).render(
	<StrictMode>
		<QueryClientProvider client={queryClient}>
			<Notifications />
			<RouterProvider router={router} />
		</QueryClientProvider>
	</StrictMode>,
);
