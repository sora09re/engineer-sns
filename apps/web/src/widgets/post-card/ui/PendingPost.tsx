import type { PostView } from "@/shared/api";

import { PostBody } from "./PostBody";

interface PendingPostProps {
	post: Pick<PostView, "author" | "content" | "createdAt">;
}

export const PendingPost = (props: PendingPostProps) => {
	return (
		<article aria-busy="true" class="w-full border-b border-border p-4 opacity-60">
			<PostBody post={props.post} footer={<p class="text-dimmed">送信中…</p>} />
		</article>
	);
};
