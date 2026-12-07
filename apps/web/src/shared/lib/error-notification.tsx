import { IconX } from "@tabler/icons-react";

import type { NotificationData } from "./notifications";

export const errorNotification = (message: string) => {
	return {
		autoClose: 2000,
		color: "red",
		icon: <IconX size="1rem" />,
		message,
		title: "エラー",
	} satisfies NotificationData;
};
