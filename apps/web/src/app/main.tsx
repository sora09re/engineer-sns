import "./styles.css";

import { render } from "@solidjs/web";
import { QueryClientProvider } from "@tanstack/solid-query";

import { onSignedOut } from "@/entities/account";
import { Notifications, watchColorScheme } from "@/shared/lib";

import { AppShell, queryClient, Router } from "./router";
import { accountQuery } from "./session";

watchColorScheme();

onSignedOut(() => {
	queryClient.clear();
	void queryClient.resetQueries({ queryKey: accountQuery().queryKey });
});

const rootElement = document.getElementById("root");
if (!rootElement) {
	throw new Error("#root が見つかりません。");
}

render(
	() => (
		<QueryClientProvider client={queryClient}>
			<Notifications />
			<Router>{(props) => <AppShell>{props.children}</AppShell>}</Router>
		</QueryClientProvider>
	),
	rootElement,
);
