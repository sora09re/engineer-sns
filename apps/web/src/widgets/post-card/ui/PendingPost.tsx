import { Box, Text } from "@mantine/core";

import type { PostView } from "@/shared/api";
import { PostBody } from "./PostBody";

interface PendingPostProps {
	post: Pick<PostView, "author" | "content" | "createdAt">;
}

export const PendingPost = ({ post }: PendingPostProps) => {
	return (
		<Box
			component="article"
			aria-busy
			p="md"
			w="100%"
			style={{ borderBottom: "var(--app-border)", opacity: 0.6 }}
		>
			<PostBody post={post} footer={<Text c="dimmed">送信中…</Text>} />
		</Box>
	);
};
