import { createSignal, onFlush, Show } from "solid-js";

import { UserValuesForm, type UserValuesSubmission } from "@/features/user-values-form";
import { useUpdateCurrentUser } from "../api/useUpdateCurrentUser";
import { notifyMutation } from "@/shared/lib";
import type { LoginUser, UserValues } from "@/shared/api";
import { Button, Modal } from "@/shared/ui";

interface EditProfileButtonProps {
	currentUser: LoginUser;
}

const valuesOf = ({ id: _id, ...values }: LoginUser): UserValues => values;

export const EditProfileButton = (props: EditProfileButtonProps) => {
	const updateUser = useUpdateCurrentUser();
	const [editing, setEditing] = createSignal<UserValues | null>(null);

	const editProfile = async (submission: UserValuesSubmission) => {
		if (await notifyMutation(updateUser, submission, { label: "更新" })) {
			onFlush(() => setEditing(null));
		}
	};

	return (
		<>
			<Button variant="dark-outline" onClick={() => setEditing(valuesOf(props.currentUser))}>
				プロフィールを編集
			</Button>
			<Modal
				opened={editing() !== null}
				onClose={() => {
					if (!updateUser.isPending) {
						setEditing(null);
					}
				}}
				title="プロフィールを編集"
			>
				<Show when={editing()}>
					{(initialValues) => (
						<div class="p-4">
							<UserValuesForm
								initialValues={initialValues()}
								withEmail={false}
								submitLabel="保存"
								isSubmitting={updateUser.isPending}
								onSubmit={(submission) => {
									void editProfile(submission);
								}}
							/>
						</div>
					)}
				</Show>
			</Modal>
		</>
	);
};
