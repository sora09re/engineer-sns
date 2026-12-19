import { queryOptions } from "@tanstack/react-query";

import { type JsonResponse, parse } from "./response";

export const jsonQuery = <Key extends readonly unknown[], Data>(
	queryKey: Key,
	request: () => Promise<JsonResponse<Data>>,
) => {
	return queryOptions({
		queryKey,
		queryFn: async (): Promise<Data> => parse(await request()),
	});
};
