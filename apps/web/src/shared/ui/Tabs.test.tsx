import { fireEvent, render, screen } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { describe, expect, it } from "vite-plus/test";

import { Tabs } from "./Tabs";

const Controlled = () => {
	const [value, setValue] = createSignal<"posts" | "users">("posts");
	return (
		<Tabs
			value={value()}
			onChange={setValue}
			tabs={[
				{ value: "posts", label: "投稿", panel: () => <p>投稿の一覧</p> },
				{ value: "users", label: "ユーザー", panel: () => <p>ユーザーの一覧</p> },
			]}
		/>
	);
};

describe("Tabs", () => {
	it("選ばれたタブだけが、表示中のパネルを指す", () => {
		render(() => <Controlled />);

		const panel = screen.getByRole("tabpanel", { name: "投稿" });
		expect(screen.getByRole("tab", { name: "投稿" })).toHaveAttribute("aria-controls", panel.id);
		expect(screen.getByRole("tab", { name: "ユーザー" })).not.toHaveAttribute("aria-controls");
	});

	it("→ で次のタブを選んでフォーカスし、既定の動きを止める", () => {
		render(() => <Controlled />);
		const posts = screen.getByRole("tab", { name: "投稿" });
		posts.focus();

		const notPrevented = fireEvent.keyDown(posts, { key: "ArrowRight" });
		flush();

		expect(notPrevented).toBe(false);
		const users = screen.getByRole("tab", { name: "ユーザー" });
		expect(users).toHaveFocus();
		expect(users).toHaveAttribute("aria-selected", "true");
		expect(screen.getByText("ユーザーの一覧")).toBeInTheDocument();
	});

	it("← は先頭から最後のタブに回る", () => {
		render(() => <Controlled />);
		const posts = screen.getByRole("tab", { name: "投稿" });
		posts.focus();

		fireEvent.keyDown(posts, { key: "ArrowLeft" });

		expect(screen.getByRole("tab", { name: "ユーザー" })).toHaveFocus();
	});
});
