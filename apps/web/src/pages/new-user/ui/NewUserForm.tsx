import { useNavigate } from "@tanstack/solid-router";

import { UserValuesForm, type UserValuesSubmission } from "@/features/user-values-form";
import { useCreateCurrentUser } from "../api/useCreateCurrentUser";
import { notifyMutation } from "@/shared/lib";
import type { Account } from "@/entities/account";

interface NewUserFormProps {
	account: Account;
}

export const NewUserForm = (props: NewUserFormProps) => {
	const navigate = useNavigate();
	const createUser = useCreateCurrentUser();

	const handleSubmit = async (submission: UserValuesSubmission) => {
		const notice = { label: "ユーザー登録", report: "failure" } as const;
		if (await notifyMutation(createUser, submission, notice)) {
			await navigate({ to: "/" });
		}
	};

	return (
		<div class="mx-auto max-w-[400px] p-5">
			<div class="p-4">
				<h1 class="text-center text-lg leading-[1.45] font-bold">ユーザー新規登録</h1>
				<div class="mt-[15px]">
					<UserValuesForm
						initialValues={{
							bio: null,
							email: props.account.email ?? "",
							location: null,
							name: props.account.name ?? "",
							profileImageUrl: props.account.avatarUrl ?? null,
							username: "",
							website: null,
						}}
						withEmail
						submitLabel="送信"
						isSubmitting={createUser.isPending}
						onSubmit={(submission) => {
							void handleSubmit(submission);
						}}
					/>
				</div>
			</div>
		</div>
	);
};
