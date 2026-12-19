import { type QueryClient, queryOptions, useQuery } from "@tanstack/solid-query";
import type { Accessor } from "solid-js";

import { type JsonResponse, parseOrNull } from "./response";

export class NotFoundError extends Error {
	constructor() {
		super("ページが見つかりません。");
		this.name = "NotFoundError";
	}
}

interface DetailQueryOptions<Data> {
	queryKey: (id: string) => readonly unknown[];
	request: (id: string) => Promise<JsonResponse<Data>>;
}

export const defineDetailQuery = <Data>({ queryKey, request }: DetailQueryOptions<Data>) => {
	const query = (id: string) => {
		return queryOptions({
			queryKey: queryKey(id),
			queryFn: async (): Promise<Data | null> => parseOrNull(await request(id)),
		});
	};

	const found = (data: Data | null): Data => {
		if (data === null) {
			throw new NotFoundError();
		}
		return data;
	};

	return {
		load: async (queryClient: QueryClient, id: string): Promise<void> => {
			await queryClient.prefetchQuery(query(id));
		},
		useData: (id: Accessor<string>): Accessor<Data> => {
			const result = useQuery(() => query(id()));
			return () => found(result.data);
		},
	};
};
