import { notifications as store } from "@mantine/notifications";
import { act, screen, waitFor } from "@testing-library/react";
import { afterEach } from "vite-plus/test";

afterEach(() => {
	act(() => {
		store.clean();
	});
});

const notifications = (text: string) => {
	return screen.queryAllByRole("alert").filter((alert) => alert.textContent?.includes(text));
};

export const findNotification = (text: string) => {
	return waitFor(() => {
		const [found, ...rest] = notifications(text);
		if (!found || rest.length > 0) {
			throw new Error(`「${text}」を含む通知がちょうど 1 つではない。`);
		}
		return found;
	});
};
