import { useNavigate } from "@tanstack/solid-router";
import { Show } from "solid-js";

import { isCardClick } from "@/shared/lib";
import { PostActionMenu } from "./PostActionMenu";
import { PostActionsButtonGroup } from "./PostActionsButtonGroup";
import { PostBody } from "./PostBody";
import type { PostView } from "@/shared/api";

interface PostProps {
	post: PostView;
	onDeleted?: () => void;
}

export const Post = (props: PostProps) => {
	const navigate = useNavigate();

	return (
		<article
			class="relative w-full cursor-pointer border-b border-border p-4"
			onClick={(event) => {
				if (isCardClick(event)) {
					void navigate({ to: "/posts/$postId", params: { postId: props.post.id } });
				}
			}}
		>
			<Show when={props.post.canDelete}>
				<PostActionMenu postId={props.post.id} onDeleted={props.onDeleted} />
			</Show>
			<PostBody post={props.post} footer={<PostActionsButtonGroup post={props.post} />} />
		</article>
	);
};
