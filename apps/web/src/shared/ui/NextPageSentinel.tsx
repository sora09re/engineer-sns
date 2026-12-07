import { createEffect, createMemo, createSignal, onSettled, Show } from "solid-js";

import { Button } from "./Button";
import { Loader } from "./Loader";

interface NextPageQuery {
	hasNextPage: boolean;
	isFetchingNextPage: boolean;
	isFetchNextPageError: boolean;
	fetchNextPage: () => Promise<unknown>;
}

const Sentinel = (props: { query: NextPageQuery }) => {
	const [intersecting, setIntersecting] = createSignal(false);
	let observer: IntersectionObserver | undefined;
	onSettled(() => {
		return () => {
			observer?.disconnect();
		};
	});
	const observe = (element: HTMLDivElement) => {
		observer = new IntersectionObserver(([entry]) => {
			setIntersecting(entry?.isIntersecting ?? false);
		});
		observer.observe(element);
	};

	const shouldFetch = createMemo(() => {
		return intersecting() && !props.query.isFetchingNextPage && !props.query.isFetchNextPageError;
	});
	createEffect(shouldFetch, (should) => {
		if (should) {
			void props.query.fetchNextPage();
		}
	});

	return (
		<div ref={observe} class="flex justify-center py-4">
			<Show when={props.query.isFetchNextPageError} fallback={<Loader />}>
				<Button variant="subtle" onClick={() => props.query.fetchNextPage()}>
					続きを読み込む
				</Button>
			</Show>
		</div>
	);
};

export const NextPageSentinel = (props: { query: NextPageQuery }) => {
	return (
		<Show when={props.query.hasNextPage}>
			<Sentinel query={props.query} />
		</Show>
	);
};
