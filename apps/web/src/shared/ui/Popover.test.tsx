import { render, screen } from "@solidjs/testing-library";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vite-plus/test";

import { Popover } from "./Popover";

describe("Popover", () => {
	it("中にフォーカスがあるときに Escape で閉じると、開いたボタンに戻る", async () => {
		const user = userEvent.setup();
		render(() => (
			<Popover label="アカウント" trigger="me">
				<button type="button">設定</button>
			</Popover>
		));
		const trigger = screen.getByRole("button", { name: "アカウント" });
		await user.click(trigger);
		screen.getByRole("button", { name: "設定" }).focus();

		await user.keyboard("{Escape}");

		expect(screen.queryByRole("button", { name: "設定" })).not.toBeInTheDocument();
		expect(trigger).toHaveFocus();
	});

	it("外を押すと閉じる", async () => {
		const user = userEvent.setup();
		render(() => (
			<>
				<Popover label="アカウント" trigger="me">
					<button type="button">設定</button>
				</Popover>
				<p>外</p>
			</>
		));
		await user.click(screen.getByRole("button", { name: "アカウント" }));

		await user.click(screen.getByText("外"));

		expect(screen.queryByRole("button", { name: "設定" })).not.toBeInTheDocument();
	});
});
