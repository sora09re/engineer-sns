import { Button, Modal, Paper } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { useState } from "react";

import { UserValuesForm, type UserValuesSubmission } from "@/features/user-values-form";
import { useUpdateCurrentUser } from "../api/useUpdateCurrentUser";
import { notifyMutation } from "@/shared/lib";
import type { LoginUser } from "@/shared/api";

interface EditProfileButtonProps {
	currentUser: LoginUser;
}

export const EditProfileButton = ({ currentUser }: EditProfileButtonProps) => {
	const updateUser = useUpdateCurrentUser();
	const [opened, modal] = useDisclosure(false);
	const [openCount, setOpenCount] = useState(0);

	const open = () => {
		setOpenCount(openCount + 1);
		modal.open();
	};

	const editProfile = async (submission: UserValuesSubmission) => {
		if (await notifyMutation(updateUser, submission, { label: "更新" })) {
			modal.close();
		}
	};

	return (
		<>
			<Button variant="outline" color="dark" onClick={open}>
				プロフィールを編集
			</Button>
			<Modal opened={opened} onClose={modal.close} title="プロフィールを編集" withCloseButton>
				<Paper p="md">
					<UserValuesForm
						key={openCount}
						initialValues={{
							bio: currentUser.bio,
							email: currentUser.email,
							location: currentUser.location,
							name: currentUser.name,
							profile_image_url: currentUser.profile_image_url,
							username: currentUser.username,
							website: currentUser.website,
						}}
						withEmail={false}
						submitLabel="保存"
						isSubmitting={updateUser.isPending}
						onSubmit={(submission) => {
							void editProfile(submission);
						}}
					/>
				</Paper>
			</Modal>
		</>
	);
};
