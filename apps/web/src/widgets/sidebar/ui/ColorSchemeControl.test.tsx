import { MantineProvider } from "@mantine/core";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

import { ColorSchemeControl } from "./ColorSchemeControl";

const renderControl = () => {
	return render(
		<MantineProvider defaultColorScheme="auto">
			<ColorSchemeControl />
		</MantineProvider>,
	);
};

const appliedColorScheme = () => {
	return document.documentElement.getAttribute("data-mantine-color-scheme");
};

afterEach(() => {
	window.localStorage.clear();
	vi.restoreAllMocks();
});

describe("ColorSchemeControl", () => {
	it("選んだ色のテーマを画面に当て、読み込み直しても保つ", async () => {
		const user = userEvent.setup();
		const { unmount } = renderControl();

		await user.click(screen.getByRole("radio", { name: "ダーク" }));
		expect(appliedColorScheme()).toBe("dark");

		await user.click(screen.getByRole("radio", { name: "ライト" }));
		expect(appliedColorScheme()).toBe("light");

		await user.click(screen.getByRole("radio", { name: "ダーク" }));
		unmount();
		renderControl();

		expect(screen.getByRole("radio", { name: "ダーク" })).toBeChecked();
		expect(appliedColorScheme()).toBe("dark");
	});

	it("システムを選ぶと OS の設定に従う", async () => {
		const matchMedia = window.matchMedia;
		vi.spyOn(window, "matchMedia").mockImplementation((query) => {
			return { ...matchMedia(query), matches: query === "(prefers-color-scheme: dark)" };
		});
		const user = userEvent.setup();
		renderControl();

		await user.click(screen.getByRole("radio", { name: "ライト" }));
		expect(appliedColorScheme()).toBe("light");

		await user.click(screen.getByRole("radio", { name: "システム" }));
		expect(appliedColorScheme()).toBe("dark");
	});
});
