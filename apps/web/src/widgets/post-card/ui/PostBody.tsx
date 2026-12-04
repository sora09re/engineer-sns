import { Avatar, Box, Group, Space, Text } from "@mantine/core";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { ContentPart, parseContent } from "@/entities/post";
import type { PostView } from "@/shared/api";
import { DateFormat } from "@/shared/ui";

interface PostBodyProps {
	post: Pick<PostView, "author" | "content" | "createdAt">;
	footer: ReactNode;
}

export const PostBody = ({ post, footer }: PostBodyProps) => {
	const parsedContent = parseContent(post.content);

	return (
		<Group align="start">
			<Box>
				<Link to="/profile/$userId" params={{ userId: post.author.id }}>
					<Avatar src={post.author.profileImageUrl} alt="投稿したユーザーのプロフィール画像" />
				</Link>
			</Box>
			<Box>
				<Group gap="xs">
					<Link
						to="/profile/$userId"
						params={{ userId: post.author.id }}
						style={{ textDecoration: "none" }}
					>
						<Text fw={700} c="bright">
							{post.author.name}
						</Text>
					</Link>
					<Text c="dimmed">@{post.author.username}</Text>
					<Text c="dimmed">
						<DateFormat date={post.createdAt} />
					</Text>
				</Group>
				{parsedContent.map((part) => {
					return <ContentPart key={part.offset} part={part} />;
				})}
				<Space h="md" />
				{footer}
			</Box>
		</Group>
	);
};
