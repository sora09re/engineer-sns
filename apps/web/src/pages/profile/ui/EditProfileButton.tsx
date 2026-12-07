import { useState } from "react";

import { UserValuesForm, type UserValuesSubmission } from "@/features/user-values-form";
import { useUpdateCurrentUser } from "../api/useUpdateCurrentUser";
import { notifyMutation } from "@/shared/lib";
import type { LoginUser } from "@/shared/api";
import { Button, Modal } from "@/shared/ui";

interface EditProfileButtonProps {
	currentUser: LoginUser;
}

export const EditProfileButton = ({ currentUser }: EditProfileButtonProps) => {
	const updateUser = useUpdateCurrentUser();
	const [opened, setOpened] = useState(false);
	const [openCount, setOpenCount] = useState(0);
	const { id: _id, ...initialValues } = currentUser;

	const open = () => {
		setOpenCount(openCount + 1);
		setOpened(true);
	};

	const editProfile = async (submission: UserValuesSubmission) => {
		if (await notifyMutation(updateUser, submission, { label: "更新" })) {
			setOpened(false);
		}
	};

	return (
		<>
			<Button variant="dark-outline" onClick={open}>
				プロフィールを編集
			</Button>
			<Modal opened={opened} onClose={() => setOpened(false)} title="プロフィールを編集">
				<div className="p-4">
					<UserValuesForm
						key={openCount}
						initialValues={initialValues}
						withEmail={false}
						submitLabel="保存"
						isSubmitting={updateUser.isPending}
						onSubmit={(submission) => {
							void editProfile(submission);
						}}
					/>
				</div>
			</Modal>
		</>
	);
};
