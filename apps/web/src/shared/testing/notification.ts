import { screen, waitFor } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach } from "vite-plus/test";

import { notifications as store } from "@/shared/lib";

afterEach(() => {
	store.clean();
	flush();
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
