import { createSignal } from "solid-js";

import { useCurrentUser } from "@/entities/user";
import { NewPostForm } from "@/features/create-post";
import { Button, Modal } from "@/shared/ui";

import { sideBarWidthBase } from "../config/sideBarWidth";
import { AccountButton } from "./AccountButton";
import { LogoutButton } from "./LogoutButton";
import { MainLinks } from "./MainLinks";

export const Sidebar = () => {
	const currentUser = useCurrentUser();
	const [isPostModalOpened, setPostModalOpened] = createSignal(false);
	const closePostModal = () => setPostModalOpened(false);

	return (
		<nav
			class="fixed top-0 bottom-0 left-0 z-[1] flex h-screen flex-col border-r border-border bg-body p-6"
			style={{ width: `${sideBarWidthBase}px` }}
		>
			<div class="mt-4 flex flex-1 flex-col items-start px-5">
				<MainLinks currentUserId={currentUser().id} />
				<Button class="mt-6 text-base! font-bold!" onClick={() => setPostModalOpened(true)}>
					投稿する
				</Button>
				<Modal
					size={800}
					ariaLabel="新規投稿"
					opened={isPostModalOpened()}
					onClose={closePostModal}
				>
					<NewPostForm onPosted={closePostModal} />
				</Modal>
				<div class="mt-4">
					<LogoutButton />
				</div>
			</div>
			<AccountButton currentUser={currentUser()} />
		</nav>
	);
};
