import { type InfiniteData, infiniteQueryOptions } from "@tanstack/solid-query";

import { type JsonResponse, parse } from "./response";

interface Page<Item> {
	items: Item[];
	nextCursor: string | null;
}

type PageResponse<Item> = JsonResponse & { json: () => Promise<Page<Item>> };

const itemsOf = <Item>(data: InfiniteData<Page<Item>, string | undefined>) => {
	return data.pages.flatMap((page) => page.items);
};

export const infiniteJsonQuery = <Key extends readonly unknown[], Item>(
	queryKey: Key,
	request: (cursor: string | undefined) => Promise<PageResponse<Item>>,
) => {
	return infiniteQueryOptions({
		queryKey,
		queryFn: async ({ pageParam }): Promise<Page<Item>> => parse(await request(pageParam)),
		initialPageParam: undefined as string | undefined,
		getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
		select: itemsOf<Item>,
	});
};
