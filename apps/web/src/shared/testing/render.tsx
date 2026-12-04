import { MantineProvider } from "@mantine/core";
import { Notifications } from "@mantine/notifications";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";

export const renderWithApp = (ui: ReactNode) => {
	const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
	render(
		<MantineProvider env="test">
			<Notifications />
			<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
		</MantineProvider>,
	);
	return { user: userEvent.setup() };
};
