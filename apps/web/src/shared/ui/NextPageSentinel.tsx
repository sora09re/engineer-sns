import { Button, Center, Loader } from "@mantine/core";
import { useIntersection } from "@mantine/hooks";
import { useEffect } from "react";

interface NextPageSentinelProps {
	query: {
		hasNextPage: boolean;
		isFetchingNextPage: boolean;
		isFetchNextPageError: boolean;
		fetchNextPage: () => Promise<unknown>;
	};
}

export const NextPageSentinel = ({ query }: NextPageSentinelProps) => {
	const { ref, entry } = useIntersection<HTMLDivElement>();
	const { hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage } = query;
	const shouldFetch =
		(entry?.isIntersecting ?? false) && hasNextPage && !isFetchingNextPage && !isFetchNextPageError;

	useEffect(() => {
		if (shouldFetch) {
			void fetchNextPage();
		}
	}, [shouldFetch, fetchNextPage]);

	if (!hasNextPage) {
		return null;
	}
	return (
		<Center ref={ref} py="md">
			{isFetchNextPageError ? (
				<Button variant="subtle" onClick={() => fetchNextPage()}>
					続きを読み込む
				</Button>
			) : (
				<Loader />
			)}
		</Center>
	);
};
