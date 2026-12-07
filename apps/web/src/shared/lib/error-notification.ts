import { IconX } from "../ui/icons";
import type { NotificationData } from "./notifications";

export const errorNotification = (message: string) => {
	return {
		autoClose: 2000,
		color: "red",
		icon: IconX,
		message,
		title: "エラー",
	} satisfies NotificationData;
};
