import { createFileRoute } from "@tanstack/solid-router";

import { commentsQuery, postDetail } from "@/entities/post";
import { PostDetailPage } from "@/pages/post-detail";
import { pageTitle } from "@/shared/lib";

export const Route = createFileRoute("/_authed/posts/$postId")({
	head: () => pageTitle("投稿"),
	loader: async ({ context, params }) => {
		await Promise.all([
			postDetail.load(context.queryClient, params.postId),
			context.queryClient.ensureInfiniteQueryData(commentsQuery(params.postId)),
		]);
	},
	component: RouteComponent,
});

function RouteComponent() {
	const params = Route.useParams();
	return <PostDetailPage postId={params().postId} />;
}
