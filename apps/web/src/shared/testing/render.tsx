import { MantineProvider } from "@mantine/core";
import { Notifications } from "@mantine/notifications";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";

export const renderWithApp = (ui: ReactNode) => {
	const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
	const withApp = (node: ReactNode) => {
		return (
			<MantineProvider env="test">
				<Notifications />
				<QueryClientProvider client={queryClient}>{node}</QueryClientProvider>
			</MantineProvider>
		);
	};
	const { rerender } = render(withApp(ui));
	return {
		user: userEvent.setup(),
		rerender: (next: ReactNode) => {
			rerender(withApp(next));
		},
	};
};
