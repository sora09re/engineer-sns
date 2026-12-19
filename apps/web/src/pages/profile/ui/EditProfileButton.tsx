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
	const { id: _id, ...initialValues } = currentUser;

	const editProfile = async (submission: UserValuesSubmission) => {
		if (await notifyMutation(updateUser, submission, { label: "更新" })) {
			setOpened(false);
		}
	};

	return (
		<>
			<Button
				variant="dark-outline"
				onClick={() => {
					setOpened(true);
				}}
			>
				プロフィールを編集
			</Button>
			<Modal
				opened={opened}
				onClose={() => {
					if (!updateUser.isPending) {
						setOpened(false);
					}
				}}
				title="プロフィールを編集"
			>
				<div className="p-4">
					<UserValuesForm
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
