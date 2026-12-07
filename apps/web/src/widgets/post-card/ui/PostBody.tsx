import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { ContentPart, parseContent } from "@/entities/post";
import type { PostView } from "@/shared/api";
import { Avatar, DateFormat } from "@/shared/ui";

interface PostBodyProps {
	post: Pick<PostView, "author" | "content" | "createdAt">;
	footer: ReactNode;
}

export const PostBody = ({ post, footer }: PostBodyProps) => {
	const parsedContent = parseContent(post.content);

	return (
		<div className="flex items-start gap-4">
			<Link to="/profile/$userId" params={{ userId: post.author.id }} className="flex">
				<Avatar src={post.author.profileImageUrl} alt="投稿したユーザーのプロフィール画像" />
			</Link>
			<div className="min-w-0">
				<div className="flex flex-wrap items-center gap-2.5">
					<Link to="/profile/$userId" params={{ userId: post.author.id }}>
						<span className="block font-bold text-bright">{post.author.name}</span>
					</Link>
					<span className="text-dimmed">@{post.author.username}</span>
					<span className="text-dimmed">
						<DateFormat date={post.createdAt} />
					</span>
				</div>
				{parsedContent.map((part) => {
					return <ContentPart key={part.offset} part={part} />;
				})}
				<div className="h-4" />
				{footer}
			</div>
		</div>
	);
};
