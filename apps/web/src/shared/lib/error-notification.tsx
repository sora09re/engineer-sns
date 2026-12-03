import type { NotificationData } from "@mantine/notifications";
import { IconX } from "@tabler/icons-react";

export const errorNotification = (message: string) => {
	return {
		autoClose: 2000,
		color: "red",
		icon: <IconX size="1rem" />,
		message,
		title: "エラー",
	} satisfies NotificationData;
};
