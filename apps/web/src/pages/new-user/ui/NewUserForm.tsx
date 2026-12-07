import { useNavigate } from "@tanstack/react-router";

import { UserValuesForm, type UserValuesSubmission } from "@/features/user-values-form";
import { useCreateCurrentUser } from "../api/useCreateCurrentUser";
import { notifyMutation } from "@/shared/lib";
import type { Account } from "@/entities/account";

interface NewUserFormProps {
	account: Account;
}

export const NewUserForm = ({ account }: NewUserFormProps) => {
	const navigate = useNavigate();
	const createUser = useCreateCurrentUser();

	const handleSubmit = async (submission: UserValuesSubmission) => {
		const notice = { label: "ユーザー登録", report: "failure" } as const;
		if (await notifyMutation(createUser, submission, notice)) {
			await navigate({ to: "/" });
		}
	};

	return (
		<div className="mx-auto max-w-[400px] p-5">
			<div className="p-4">
				<h1 className="text-center text-lg leading-[1.45] font-bold">ユーザー新規登録</h1>
				<div className="mt-[15px]">
					<UserValuesForm
						initialValues={{
							bio: null,
							email: account.email ?? "",
							location: null,
							name: account.name ?? "",
							profileImageUrl: account.avatarUrl ?? null,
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
