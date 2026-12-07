import type { PostView } from "@/shared/api";

import { PostBody } from "./PostBody";

interface PendingPostProps {
	post: Pick<PostView, "author" | "content" | "createdAt">;
}

export const PendingPost = ({ post }: PendingPostProps) => {
	return (
		<article aria-busy className="w-full border-b border-border p-4 opacity-60">
			<PostBody post={post} footer={<p className="text-dimmed">送信中…</p>} />
		</article>
	);
};
