import { render, screen } from "@solidjs/testing-library";
import { QueryClient, QueryClientProvider } from "@tanstack/solid-query";
import { type Accessor, Errored, Loading } from "solid-js";
import { describe, expect, it } from "vite-plus/test";

import { defineDetailQuery, NotFoundError } from "./detail-query";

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

	render(() => (
		<QueryClientProvider client={queryClient}>
			<Errored
				fallback={(err) => (err() instanceof NotFoundError ? <p>見つかりません</p> : <p>エラー</p>)}
			>
				<Loading fallback={<p>読み込み中</p>}>
					<p>layout</p>
					<DataPage id={() => "1"} itemDetail={itemDetail} />
				</Loading>
			</Errored>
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
