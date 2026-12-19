import { render, screen } from "@solidjs/testing-library";
import { QueryClient, QueryClientProvider } from "@tanstack/solid-query";
import {
	createMemoryHistory,
	createRootRouteWithContext,
	createRoute,
	createRouter,
	Outlet,
	RouterProvider,
} from "@tanstack/solid-router";
import type { Accessor } from "solid-js";
import { describe, expect, it } from "vite-plus/test";

import { defineDetailQuery } from "./detail-query";

const response = (status: number, body: unknown) => {
	return { ok: status < 400, status, json: async () => body as { name: string } };
};

type ItemDetail = ReturnType<typeof defineDetailQuery<{ name: string }>>;

const DataPage = (props: { id: Accessor<string>; itemDetail: ItemDetail }) => {
	const item = props.itemDetail.useData(props.id);
	return <p>{item().name}</p>;
};

const setup = (initial: Record<string, { name: string } | "broken" | undefined>) => {
	const items = { ...initial };
	const itemDetail = defineDetailQuery({
		queryKey: (id) => ["items", id],
		request: async (id) => {
			const item = items[id];
			if (item === "broken") {
				return response(500, { message: "server error" });
			}
			return item ? response(200, item) : response(404, { message: "not found" });
		},
	});

	const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
	const rootRoute = createRootRouteWithContext<{ queryClient: QueryClient }>()({
		component: () => (
			<>
				<p>layout</p>
				<Outlet />
			</>
		),
		notFoundComponent: () => <p>見つかりません</p>,
	});
	const itemRoute = createRoute({
		getParentRoute: () => rootRoute,
		path: "/items/$id",
		loader: ({ context, params }) => itemDetail.load(context.queryClient, params.id),
		component: () => <DataPage id={() => "1"} itemDetail={itemDetail} />,
	});
	const router = createRouter({
		routeTree: rootRoute.addChildren([itemRoute]),
		context: { queryClient },
		defaultErrorComponent: () => <p>エラー</p>,
		history: createMemoryHistory({ initialEntries: ["/items/1"] }),
	});

	render(() => (
		<QueryClientProvider client={queryClient}>
			<RouterProvider router={router} />
		</QueryClientProvider>
	));

	return { items, queryClient, itemDetail };
};

describe("defineDetailQuery", () => {
	it("見つかったら、その値をページに渡す", async () => {
		setup({ "1": { name: "item 1" } });

		expect(await screen.findByText("item 1")).toBeInTheDocument();
	});

	it("開く前に 404 なら、見つからないと表示する", async () => {
		setup({});

		expect(await screen.findByText("見つかりません")).toBeInTheDocument();
	});

	it("開いたあとに取り直して 404 になったら、見つからないと表示する", async () => {
		const { items, queryClient } = setup({ "1": { name: "item 1" } });
		await screen.findByText("item 1");

		delete items["1"];
		await queryClient.refetchQueries();

		expect(await screen.findByText("見つかりません")).toBeInTheDocument();
	});

	it("開く前にサーバーのエラーなら、エラーと表示する", async () => {
		setup({ "1": "broken" });

		expect(await screen.findByText("エラー")).toBeInTheDocument();
		expect(screen.queryByText("見つかりません")).not.toBeInTheDocument();
	});
});
