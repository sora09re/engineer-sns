import { IconCheck } from "../ui/icons";
import { ApiError } from "../api/response";
import { errorNotification } from "./error-notification";
import { notifications } from "./notifications";

export interface MutationNotice {
	label: string;
	success?: string;
	report?: "all" | "failure";
}

interface Mutation<V> {
	mutate: (variables: V) => Promise<unknown>;
}

const failure = (error: unknown, label: string) => {
	return errorNotification(error instanceof ApiError ? error.message : `${label}に失敗しました。`);
};

export const notifyMutation = async <V>(
	mutation: Mutation<V>,
	variables: V,
	{ label, success = `${label}に成功しました！`, report = "all" }: MutationNotice,
): Promise<boolean> => {
	const result = mutation.mutate(variables);
	if (report === "all") {
		notifications.promise(result, {
			loading: {
				loading: { label: `${label}中` },
				message: "しばらくお待ちください。",
				title: `${label}中...`,
				withCloseButton: false,
			},
			success: {
				autoClose: 2000,
				color: "green",
				icon: IconCheck,
				message: success,
				title: "成功",
			},
			error: (error) => {
				return failure(error, label);
			},
		});
	}

	try {
		await result;
	} catch (error) {
		if (report === "failure") {
			notifications.show(failure(error, label));
		}
		return false;
	}
	return true;
};
