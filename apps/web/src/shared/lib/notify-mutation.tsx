import { notifications } from "@mantine/notifications";
import { IconCheck } from "@tabler/icons-react";

import { ApiError } from "../api/response";
import { errorNotification } from "./error-notification";

export interface MutationNotice {
	label: string;
	success?: string;
	report?: "all" | "failure";
}

interface Mutation<V> {
	mutateAsync: (variables: V) => Promise<unknown>;
}

const failure = (error: unknown, label: string) => {
	return errorNotification(error instanceof ApiError ? error.message : `${label}に失敗しました。`);
};

export const notifyMutation = async <V,>(
	mutation: Mutation<V>,
	variables: V,
	{ label, success = `${label}に成功しました！`, report = "all" }: MutationNotice,
): Promise<boolean> => {
	const result = mutation.mutateAsync(variables);
	if (report === "all") {
		notifications.promise(result, {
			loading: {
				loaderProps: { role: "progressbar", "aria-label": `${label}中` },
				message: "しばらくお待ちください。",
				title: `${label}中...`,
				withCloseButton: false,
			},
			success: {
				autoClose: 2000,
				color: "green",
				icon: <IconCheck size="1rem" />,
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
