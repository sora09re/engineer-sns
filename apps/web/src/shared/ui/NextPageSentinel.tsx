import { useEffect, useState } from "react";

import { Button } from "./Button";
import { Loader } from "./Loader";

interface NextPageSentinelProps {
	query: {
		hasNextPage: boolean;
		isFetchingNextPage: boolean;
		isFetchNextPageError: boolean;
		fetchNextPage: () => Promise<unknown>;
	};
}

const useIsIntersecting = () => {
	const [element, setElement] = useState<HTMLDivElement | null>(null);
	const [intersecting, setIntersecting] = useState(false);
	useEffect(() => {
		if (!element) {
			setIntersecting(false);
			return;
		}
		const observer = new IntersectionObserver(([entry]) => {
			setIntersecting(entry?.isIntersecting ?? false);
		});
		observer.observe(element);
		return () => {
			observer.disconnect();
		};
	}, [element]);
	return { ref: setElement, intersecting };
};

export const NextPageSentinel = ({ query }: NextPageSentinelProps) => {
	const { ref, intersecting } = useIsIntersecting();
	const { hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage } = query;
	const shouldFetch = intersecting && hasNextPage && !isFetchingNextPage && !isFetchNextPageError;

	useEffect(() => {
		if (shouldFetch) {
			void fetchNextPage();
		}
	}, [shouldFetch, fetchNextPage]);

	if (!hasNextPage) {
		return null;
	}
	return (
		<div ref={ref} className="flex justify-center py-4">
			{isFetchNextPageError ? (
				<Button variant="subtle" onClick={() => fetchNextPage()}>
					続きを読み込む
				</Button>
			) : (
				<Loader />
			)}
		</div>
	);
};
