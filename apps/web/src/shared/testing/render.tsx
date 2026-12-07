import type { JSX } from "@solidjs/web";
import { render } from "@solidjs/testing-library";
import { QueryClient, QueryClientProvider } from "@tanstack/solid-query";
import userEvent from "@testing-library/user-event";
import { createSignal, flush } from "solid-js";

import { Notifications } from "@/shared/lib";

export const renderWithApp = (ui: () => JSX.Element) => {
	const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
	const [current, setCurrent] = createSignal(() => ui);
	render(() => (
		<>
			<Notifications />
			<QueryClientProvider client={queryClient}>{current()()}</QueryClientProvider>
		</>
	));
	return {
		user: userEvent.setup(),
		rerender: (next: () => JSX.Element) => {
			setCurrent(() => next);
			flush();
		},
	};
};
