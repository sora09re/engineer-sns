import { IconDots, IconTrash } from "@tabler/icons-react";
import { useState } from "react";

import { notifyMutation, useIsMounted } from "@/shared/lib";
import { Button, Menu, Modal } from "@/shared/ui";

import { useDeletePost } from "../api/useDeletePost";

interface PostActionMenuProps {
	postId: string;
	onDeleted?: () => void;
}

export const PostActionMenu = ({ postId, onDeleted }: PostActionMenuProps) => {
	const [confirming, setConfirming] = useState(false);
	const removePost = useDeletePost();
	const isMounted = useIsMounted();

	const deletePost = async () => {
		const notice = { label: "削除", success: "削除しました。" };
		const deleted = await notifyMutation(removePost, postId, notice);
		setConfirming(false);
		if (deleted && isMounted()) {
			onDeleted?.();
		}
	};

	const cancel = () => {
		if (!removePost.isPending) {
			setConfirming(false);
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
			<Modal opened={confirming} onClose={cancel} title="投稿を削除しますか？" centered>
				<p className="text-sm">削除した投稿は元に戻せません。</p>
				<div className="mt-4 flex justify-end gap-4">
					<Button variant="default" disabled={removePost.isPending} onClick={cancel}>
						キャンセル
					</Button>
					<Button
						variant="danger"
						loading={removePost.isPending}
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
