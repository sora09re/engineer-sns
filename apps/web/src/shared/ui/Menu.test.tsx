import { render, screen, waitFor } from "@solidjs/testing-library";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vite-plus/test";

import { Menu } from "./Menu";

const setup = () => {
	const selected: string[] = [];
	render(() => (
		<Menu
			label="操作"
			trigger="…"
			items={["編集", "複製", "削除"].map((label) => ({
				label,
				onClick: () => selected.push(label),
			}))}
		/>
	));
	return { user: userEvent.setup(), trigger: screen.getByRole("button", { name: "操作" }) };
};

describe("Menu", () => {
	it("閉じているときに ↓ で開くと、最初の項目に移る", async () => {
		const { user, trigger } = setup();
		trigger.focus();

		await user.keyboard("{ArrowDown}");

		await waitFor(() => {
			expect(screen.getByRole("menuitem", { name: "編集" })).toHaveFocus();
		});
	});

	it("閉じているときに ↑ で開くと、最後の項目に移る", async () => {
		const { user, trigger } = setup();
		trigger.focus();

		await user.keyboard("{ArrowUp}");

		await waitFor(() => {
			expect(screen.getByRole("menuitem", { name: "削除" })).toHaveFocus();
		});
	});

	it("Escape で閉じ、開いたボタンに戻る", async () => {
		const { user, trigger } = setup();
		trigger.focus();
		await user.keyboard("{ArrowDown}");
		await waitFor(() => {
			expect(screen.getByRole("menuitem", { name: "編集" })).toHaveFocus();
		});

		await user.keyboard("{Escape}");

		expect(screen.queryByRole("menu")).not.toBeInTheDocument();
		expect(trigger).toHaveFocus();
		expect(trigger).toHaveAttribute("aria-expanded", "false");
	});
});
