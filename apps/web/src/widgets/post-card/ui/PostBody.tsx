import type { JSX } from "@solidjs/web";
import { Link } from "@tanstack/solid-router";
import { For } from "solid-js";

import { ContentPart, parseContent } from "@/entities/post";
import type { PostView } from "@/shared/api";
import { Avatar, DateFormat } from "@/shared/ui";

interface PostBodyProps {
	post: Pick<PostView, "author" | "content" | "createdAt">;
	footer: JSX.Element;
}

export const PostBody = (props: PostBodyProps) => {
	return (
		<div class="flex items-start gap-4">
			<Link to="/profile/$userId" params={{ userId: props.post.author.id }} class="flex">
				<Avatar src={props.post.author.profileImageUrl} alt="投稿したユーザーのプロフィール画像" />
			</Link>
			<div class="min-w-0">
				<div class="flex flex-wrap items-center gap-2.5">
					<Link to="/profile/$userId" params={{ userId: props.post.author.id }}>
						<span class="block font-bold text-bright">{props.post.author.name}</span>
					</Link>
					<span class="text-dimmed">@{props.post.author.username}</span>
					<span class="text-dimmed">
						<DateFormat date={props.post.createdAt} />
					</span>
				</div>
				<For each={parseContent(props.post.content)} keyed={(part) => part.offset}>
					{(part) => <ContentPart part={part()} />}
				</For>
				<div class="h-4" />
				{props.footer}
			</div>
		</div>
	);
};
