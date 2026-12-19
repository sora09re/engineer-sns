import { type QueryClient, queryOptions, useQuery } from "@tanstack/solid-query";
import type { Accessor } from "solid-js";
import { notFound, rootRouteId } from "@tanstack/solid-router";

import { type JsonResponse, parseOrNull } from "./response";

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
			throw notFound({ routeId: rootRouteId });
		}
		return data;
	};

	return {
		load: async (queryClient: QueryClient, id: string): Promise<Data> => {
			return found(await queryClient.ensureQueryData(query(id)));
		},
		useData: (id: Accessor<string>): Accessor<Data> => {
			const result = useQuery(() => query(id()));
			return () => found(result.data);
		},
	};
};
