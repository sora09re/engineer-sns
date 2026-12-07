import { queryOptions } from "@tanstack/solid-query";

import { type JsonResponse, parse } from "./response";

export const jsonQuery = <Key extends readonly unknown[], R extends JsonResponse>(
	queryKey: Key,
	request: () => Promise<R>,
) => {
	type Data = Awaited<ReturnType<R["json"]>>;
	return queryOptions({
		queryKey,
		queryFn: async (): Promise<Data> => parse(await request()),
	});
};
