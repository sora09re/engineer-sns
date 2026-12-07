import { createSignal, onFlush } from "solid-js";

import { notifyMutation } from "@/shared/lib";
import { Button, IconDots, IconTrash, Menu, Modal } from "@/shared/ui";

import { useDeletePost } from "../api/useDeletePost";

interface PostActionMenuProps {
	postId: string;
	onDeleted?: () => void;
}

export const PostActionMenu = (props: PostActionMenuProps) => {
	const [confirming, setConfirming] = createSignal(false);
	const removePost = useDeletePost();

	const deletePost = async () => {
		onFlush(() => setConfirming(false));
		const notice = { label: "削除", success: "削除しました。" };
		if (await notifyMutation(removePost, props.postId, notice)) {
			props.onDeleted?.();
		}
	};

	return (
		<>
			<Menu
				label="投稿メニュー"
				class="absolute top-2.5 right-5"
				trigger={<IconDots />}
				items={[
					{
						label: "削除",
						icon: () => <IconTrash size={14} />,
						danger: true,
						onClick: () => setConfirming(true),
					},
				]}
			/>
			<Modal
				opened={confirming()}
				onClose={() => setConfirming(false)}
				title="投稿を削除しますか？"
				centered
			>
				<p class="text-sm">削除した投稿は元に戻せません。</p>
				<div class="mt-4 flex justify-end gap-4">
					<Button variant="default" onClick={() => setConfirming(false)}>
						キャンセル
					</Button>
					<Button variant="danger" onClick={() => void deletePost()}>
						削除する
					</Button>
				</div>
			</Modal>
		</>
	);
};
