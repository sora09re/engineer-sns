import { IconDots, IconTrash } from "@tabler/icons-react";
import { useState } from "react";

import { notifyMutation } from "@/shared/lib";
import { Button, Menu, Modal } from "@/shared/ui";

import { useDeletePost } from "../api/useDeletePost";

interface PostActionMenuProps {
	postId: string;
	onDeleted?: () => void;
}

export const PostActionMenu = ({ postId, onDeleted }: PostActionMenuProps) => {
	const [confirming, setConfirming] = useState(false);
	const removePost = useDeletePost();

	const deletePost = async () => {
		setConfirming(false);
		if (await notifyMutation(removePost, postId, { label: "削除", success: "削除しました。" })) {
			onDeleted?.();
		}
	};

	return (
		<>
			<Menu
				label="投稿メニュー"
				className="absolute top-2.5 right-5"
				trigger={<IconDots />}
				items={[
					{
						label: "削除",
						icon: <IconTrash size={14} />,
						danger: true,
						onClick: () => setConfirming(true),
					},
				]}
			/>
			<Modal
				opened={confirming}
				onClose={() => setConfirming(false)}
				title="投稿を削除しますか？"
				centered
			>
				<p className="text-sm">削除した投稿は元に戻せません。</p>
				<div className="mt-4 flex justify-end gap-4">
					<Button variant="default" onClick={() => setConfirming(false)}>
						キャンセル
					</Button>
					<Button
						variant="danger"
						onClick={() => {
							void deletePost();
						}}
					>
						削除する
					</Button>
				</div>
			</Modal>
		</>
	);
};
