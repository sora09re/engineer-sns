import { type QueryClient, queryOptions, useQuery } from "@tanstack/solid-query";
import type { Accessor } from "solid-js";
import { notFound, rootRouteId } from "@tanstack/solid-router";

import { type JsonResponse, parseOrNull } from "./response";

interface DetailQueryOptions<R extends JsonResponse> {
	queryKey: (id: string) => readonly unknown[];
	request: (id: string) => Promise<R>;
}

export const defineDetailQuery = <R extends JsonResponse>({
	queryKey,
	request,
}: DetailQueryOptions<R>) => {
	type Data = Awaited<ReturnType<R["json"]>>;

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
