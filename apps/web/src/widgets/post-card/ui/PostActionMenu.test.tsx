import { MantineProvider } from "@mantine/core";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vite-plus/test";

import { PostActionMenu } from "./PostActionMenu";

const mutateAsync = vi.fn(async () => {});

vi.mock("@/shared/api", () => {
	return {};
});
vi.mock("../api/useDeletePost", () => {
	return {
		useDeletePost: () => {
			return { mutateAsync };
		},
	};
});

const postId = "00000000-0000-0000-0000-000000000001";

describe("PostActionMenu", () => {
	beforeEach(() => {
		mutateAsync.mockClear();
	});

	it("メニューの「削除」だけでは消さず、確認で「削除する」を押すと消す", async () => {
		const user = userEvent.setup();
		render(
			<MantineProvider env="test">
				<PostActionMenu postId={postId} />
			</MantineProvider>,
		);

		await user.click(screen.getByRole("button", { name: "投稿メニュー" }));
		await user.click(await screen.findByRole("menuitem", { name: "削除" }));

		expect(mutateAsync).not.toHaveBeenCalled();
		const dialog = await screen.findByRole("dialog");

		await user.click(within(dialog).getByRole("button", { name: "削除する" }));

		expect(mutateAsync).toHaveBeenCalledWith(postId);
	});

	it("確認で「キャンセル」を押すと消さない", async () => {
		const user = userEvent.setup();
		render(
			<MantineProvider env="test">
				<PostActionMenu postId={postId} />
			</MantineProvider>,
		);

		await user.click(screen.getByRole("button", { name: "投稿メニュー" }));
		await user.click(await screen.findByRole("menuitem", { name: "削除" }));
		await user.click(
			within(await screen.findByRole("dialog")).getByRole("button", { name: "キャンセル" }),
		);

		expect(mutateAsync).not.toHaveBeenCalled();
	});
});
