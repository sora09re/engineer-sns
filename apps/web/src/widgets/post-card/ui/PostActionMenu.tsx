import { Box, Button, Group, Menu, Modal, Text } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconDots, IconTrash } from "@tabler/icons-react";
import { useState } from "react";

import { notifyMutation } from "@/shared/lib";

import { useDeletePost } from "../api/useDeletePost";

interface PostActionMenuProps {
	postId: string;
	onDeleted?: () => void;
}

export const PostActionMenu = ({ postId, onDeleted }: PostActionMenuProps) => {
	const [opened, setOpened] = useState(false);
	const [confirming, confirm] = useDisclosure(false);
	const removePost = useDeletePost();

	const deletePost = async () => {
		confirm.close();
		if (await notifyMutation(removePost, postId, { label: "削除", success: "削除しました。" })) {
			onDeleted?.();
		}
	};

	return (
		<>
			<Menu opened={opened} onChange={setOpened} shadow="md" width={200}>
				<Menu.Target>
					<Box
						role="button"
						aria-label="投稿メニュー"
						style={{ position: "absolute", right: 20, top: 10 }}
						onClick={(event) => {
							event.stopPropagation();
						}}
					>
						<IconDots />
					</Box>
				</Menu.Target>

				<Menu.Dropdown>
					<Menu.Item
						color="red"
						leftSection={<IconTrash size={14} />}
						fw="bold"
						onClick={(event) => {
							event.stopPropagation();
							confirm.open();
						}}
					>
						削除
					</Menu.Item>
				</Menu.Dropdown>
			</Menu>

			<Modal
				opened={confirming}
				onClose={confirm.close}
				title="投稿を削除しますか？"
				centered
				onClick={(event) => {
					event.stopPropagation();
				}}
			>
				<Text size="sm">削除した投稿は元に戻せません。</Text>
				<Group justify="flex-end" mt="md">
					<Button variant="default" onClick={confirm.close}>
						キャンセル
					</Button>
					<Button
						color="red"
						onClick={() => {
							void deletePost();
						}}
					>
						削除する
					</Button>
				</Group>
			</Modal>
		</>
	);
};
