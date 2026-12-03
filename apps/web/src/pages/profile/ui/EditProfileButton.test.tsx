import { MantineProvider } from "@mantine/core";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vite-plus/test";

import type { LoginUser } from "@/shared/api";

import { EditProfileButton } from "./EditProfileButton";

vi.mock("@/shared/api", () => {
	return {};
});
vi.mock("../api/useUpdateCurrentUser", () => {
	return {
		useUpdateCurrentUser: () => {
			return { isPending: false, mutate: vi.fn() };
		},
	};
});

const alice: LoginUser = {
	id: "00000000-0000-0000-0000-000000000001",
	bio: null,
	created_at: "2026-01-01T00:00:00Z",
	email: "alice@example.com",
	location: null,
	name: "Alice",
	profile_image_url: null,
	updated_at: "2026-01-01T00:00:00Z",
	username: "alice",
	website: null,
};

describe("EditProfileButton", () => {
	it("保存せずに閉じると、閉じ終わる前に開き直しても入力を捨ててログイン中のユーザーの値から始める", async () => {
		const user = userEvent.setup();
		render(
			<MantineProvider>
				<EditProfileButton currentUser={alice} />
			</MantineProvider>,
		);
		const edit = screen.getByRole("button", { name: "プロフィールを編集" });
		await user.click(edit);
		const name = await screen.findByLabelText(/名前/);
		await user.clear(name);
		await user.type(name, "下書き");

		await user.keyboard("{Escape}");
		await user.click(edit);

		expect(await screen.findByLabelText(/名前/)).toHaveValue("Alice");
	});
});
