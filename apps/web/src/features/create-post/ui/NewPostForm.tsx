import { useState } from "react";
import { isValidPostContent } from "@engineer-sns/shared/rules";

import { notifyMutation, useIsMounted } from "@/shared/lib";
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

export const NewPostForm = ({ parentPostId, onPosted }: NewPostFormProps) => {
	const [content, setContent] = useState("");
	const createPost = useCreatePost();
	const isMounted = useIsMounted();
	const wording = parentPostId === undefined ? wordings.post : wordings.comment;
	const canSubmit = isValidPostContent(content) && !createPost.isPending;

	const submit = async () => {
		const variables = { content, parentPostId };
		const posted = await notifyMutation(createPost, variables, { label: wording.notice });
		if (posted && isMounted()) {
			setContent("");
			onPosted?.();
		}
	};

	return (
		<div className="border-b border-border p-4">
			<Textarea
				placeholder={wording.placeholder}
				label={wording.label}
				autosize
				className="max-h-[500px] min-h-[123px]!"
				value={content}
				onChange={(e) => {
					return setContent(e.currentTarget.value);
				}}
				onKeyDown={(e) => {
					if (
						(e.metaKey || e.ctrlKey) &&
						e.key === "Enter" &&
						!e.nativeEvent.isComposing &&
						canSubmit
					) {
						e.preventDefault();
						void submit();
					}
				}}
			/>
			<Button
				fullWidth
				className="mt-4"
				onClick={submit}
				loading={createPost.isPending}
				disabled={!canSubmit}
			>
				{wording.submit}
			</Button>
		</div>
	);
};
