import { render, screen } from "@solidjs/testing-library";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/solid-query";
import {
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	RouterProvider,
} from "@tanstack/solid-router";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { ApiError } from "../api/response";
import { ErrorView } from "./ErrorView";

const setup = (failure: Error) => {
	let failing = true;
	const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
	const Page = () => {
		const query = useQuery(() => ({
			queryKey: ["item"],
			queryFn: async () => {
				if (failing) {
					throw failure;
				}
				return "取れたデータ";
			},
			throwOnError: true,
		}));
		return <p>{query.data}</p>;
	};
	const rootRoute = createRootRoute();
	const pageRoute = createRoute({ getParentRoute: () => rootRoute, path: "/", component: Page });
	const router = createRouter({
		routeTree: rootRoute.addChildren([pageRoute]),
		defaultErrorComponent: ErrorView,
		history: createMemoryHistory({ initialEntries: ["/"] }),
	});
	vi.spyOn(console, "error").mockImplementation(() => {});
	vi.spyOn(console, "warn").mockImplementation(() => {});
	render(() => (
		<QueryClientProvider client={queryClient}>
			<RouterProvider router={router} />
		</QueryClientProvider>
	));
	return {
		recover: () => {
			failing = false;
		},
	};
};

describe("ErrorView", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("再読み込みすると、失敗したクエリを取り直して画面を出す", async () => {
		const { recover } = setup(new Error("boom"));
		const retry = await screen.findByRole("button", { name: "再読み込み" });

		recover();
		await userEvent.setup().click(retry);

		expect(await screen.findByText("取れたデータ")).toBeInTheDocument();
	});

	it("API のエラーならその文言を出す", async () => {
		setup(new ApiError(403, "この投稿は見られません。"));

		expect(await screen.findByText("この投稿は見られません。")).toBeInTheDocument();
	});

	it("それ以外のエラーは中身を見せず、時間をおくよう伝える", async () => {
		setup(new TypeError("Failed to fetch"));

		expect(await screen.findByText("時間をおいて再度お試しください。")).toBeInTheDocument();
		expect(screen.queryByText("Failed to fetch")).not.toBeInTheDocument();
	});
});
