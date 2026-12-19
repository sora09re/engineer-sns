import { fireEvent, render, screen } from "@solidjs/testing-library";
import userEvent from "@testing-library/user-event";
import { createSignal } from "solid-js";
import { describe, expect, it } from "vite-plus/test";

import { Modal } from "./Modal";

const ModalWithForm = () => {
	const [opened, setOpened] = createSignal(true);
	return (
		<Modal ariaLabel="新規投稿" opened={opened()} onClose={() => setOpened(false)}>
			<input aria-label="本文" />
		</Modal>
	);
};

describe("Modal", () => {
	it("title を渡すと、その見出しで名前が付く", () => {
		render(() => (
			<Modal title="プロフィールを編集" opened onClose={() => {}}>
				中身
			</Modal>
		));

		expect(screen.getByRole("dialog", { name: "プロフィールを編集" })).toBeInTheDocument();
	});

	it("ariaLabel を渡すと、見出しがなくても名前が付く", () => {
		render(() => <ModalWithForm />);

		expect(screen.getByRole("dialog", { name: "新規投稿" })).toBeInTheDocument();
	});

	it("背景をクリックすると閉じる", async () => {
		render(() => <ModalWithForm />);

		await userEvent.setup().click(screen.getByRole("dialog", { name: "新規投稿" }));

		expect(screen.queryByRole("textbox", { name: "本文" })).not.toBeInTheDocument();
	});

	it("中で押してから背景で離しても閉じない", () => {
		render(() => <ModalWithForm />);
		const dialog = screen.getByRole("dialog", { name: "新規投稿" });

		fireEvent.pointerDown(screen.getByRole("textbox", { name: "本文" }));
		fireEvent.click(dialog);

		expect(screen.getByRole("textbox", { name: "本文" })).toBeInTheDocument();
	});
});
