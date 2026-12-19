import { createFileRoute } from "@tanstack/solid-router";

import { timelinePostsQuery } from "@/entities/post";
import { TimelinePage } from "@/pages/timeline";
import { pageTitle } from "@/shared/lib";

export const Route = createFileRoute("/_authed/")({
	head: () => pageTitle("ホーム"),
	loader: ({ context }) => context.queryClient.ensureInfiniteQueryData(timelinePostsQuery()),
	component: TimelinePage,
});
