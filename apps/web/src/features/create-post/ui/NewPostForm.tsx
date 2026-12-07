import { isValidPostContent } from "@engineer-sns/shared/rules";
import { createSignal, onSettled } from "solid-js";

import { notifyMutation } from "@/shared/lib";
import { Button, Textarea } from "@/shared/ui";

import { useCreatePost } from "../api/useCreatePost";

const wordings = {
	post: {
		label: "投稿内容",
		placeholder: "今どうしてる？",
		submit: "投稿する",
		notice: "投稿",
	},
	comment: {
		label: undefined,
		placeholder: "コメント",
		submit: "コメントする",
		notice: "コメント",
	},
} as const;

interface NewPostFormProps {
	parentPostId?: string;
	onPosted?: () => void;
}

export const NewPostForm = (props: NewPostFormProps) => {
	const [content, setContent] = createSignal("");
	const createPost = useCreatePost();
	let mounted = true;
	onSettled(() => {
		return () => {
			mounted = false;
		};
	});
	const wording = () => (props.parentPostId === undefined ? wordings.post : wordings.comment);
	const canSubmit = () => isValidPostContent(content()) && !createPost.isPending;

	const submit = async () => {
		const variables = { content: content(), parentPostId: props.parentPostId };
		const posted = await notifyMutation(createPost, variables, { label: wording().notice });
		if (posted && mounted) {
			setContent("");
			props.onPosted?.();
		}
	};

	return (
		<div class="border-b border-border p-4">
			<Textarea
				placeholder={wording().placeholder}
				label={wording().label}
				autosize
				class="max-h-[500px] min-h-[123px]!"
				value={content()}
				onInput={(e) => {
					setContent(e.currentTarget.value);
				}}
				onKeyDown={(e) => {
					if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && !e.isComposing && canSubmit()) {
						e.preventDefault();
						void submit();
					}
				}}
			/>
			<Button
				fullWidth
				class="mt-4"
				onClick={() => void submit()}
				loading={createPost.isPending}
				disabled={!canSubmit()}
			>
				{wording().submit}
			</Button>
		</div>
	);
};
