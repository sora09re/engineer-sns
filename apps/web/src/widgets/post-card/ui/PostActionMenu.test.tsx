import { screen, waitFor, within } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vite-plus/test";

import { findNotification, renderWithApp, server } from "@/shared/testing";

import { PostActionMenu } from "./PostActionMenu";

vi.mock("@/shared/api/http", () => import("@/shared/testing"));

const postId = "00000000-0000-0000-0000-000000000001";

const openConfirm = async (user: ReturnType<typeof renderWithApp>["user"]) => {
	await user.click(screen.getByRole("button", { name: "投稿メニュー" }));
	await user.click(await screen.findByRole("menuitem", { name: "削除" }));
	return screen.findByRole("dialog", { name: "投稿を削除しますか？" });
};

describe("PostActionMenu", () => {
	it("メニューの「削除」だけでは消さず、確認で「削除する」を押すと消す", async () => {
		server.respond = () => new Response(null, { status: 204 });
		const onDeleted = vi.fn();
		const { user } = renderWithApp(() => <PostActionMenu postId={postId} onDeleted={onDeleted} />);

		const dialog = await openConfirm(user);
		expect(server.requests).toEqual([]);

		await user.click(within(dialog).getByRole("button", { name: "削除する" }));

		expect(await findNotification("削除しました。")).toBeVisible();
		await waitFor(() => expect(onDeleted).toHaveBeenCalledOnce());
		expect(server.requests).toEqual([{ method: "DELETE", path: `/api/posts/${postId}` }]);
	});

	it("キーボードだけでメニューを開き、削除の確認まで進める", async () => {
		const { user } = renderWithApp(() => <PostActionMenu postId={postId} />);

		await user.tab();
		expect(screen.getByRole("button", { name: "投稿メニュー" })).toHaveFocus();
		await user.keyboard("{Enter}");
		await screen.findByRole("menuitem", { name: "削除" });
		await user.keyboard("{ArrowDown}{Enter}");

		expect(await screen.findByRole("dialog", { name: "投稿を削除しますか？" })).toBeVisible();
		expect(server.requests).toEqual([]);
	});

	it("確認で「キャンセル」を押すと消さない", async () => {
		const onDeleted = vi.fn();
		const { user } = renderWithApp(() => <PostActionMenu postId={postId} onDeleted={onDeleted} />);

		const dialog = await openConfirm(user);
		await user.click(within(dialog).getByRole("button", { name: "キャンセル" }));

		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(server.requests).toEqual([]);
		expect(onDeleted).not.toHaveBeenCalled();
	});

	it("サーバーが消せなかったら、消えたことにしない", async () => {
		server.respond = () => Response.json({ message: "削除できません。" }, { status: 403 });
		const onDeleted = vi.fn();
		const { user } = renderWithApp(() => <PostActionMenu postId={postId} onDeleted={onDeleted} />);

		const dialog = await openConfirm(user);
		await user.click(within(dialog).getByRole("button", { name: "削除する" }));

		expect(await findNotification("削除できません。")).toBeVisible();
		expect(server.requests).toHaveLength(1);
		expect(onDeleted).not.toHaveBeenCalled();
	});

	it("消しているあいだは確認を開いたままにし、もう一度は消せず、閉じられない", async () => {
		server.respond = () => new Promise<Response>(() => {});
		const { user } = renderWithApp(() => <PostActionMenu postId={postId} />);

		const dialog = await openConfirm(user);
		const confirm = within(dialog).getByRole("button", { name: "削除する" });
		await user.click(confirm);

		await waitFor(() => expect(confirm).toBeDisabled());
		expect(within(dialog).getByRole("button", { name: "キャンセル" })).toBeDisabled();
		await user.click(confirm);
		await user.click(within(dialog).getByRole("button", { name: "閉じる" }));
		await user.keyboard("{Escape}");
		expect(screen.getByRole("dialog", { name: "投稿を削除しますか？" })).toBeVisible();
		expect(server.requests).toHaveLength(1);
	});

	it("消しているあいだに外れたら、消せても onDeleted を呼ばない", async () => {
		let respond: (response: Response) => void = () => {};
		server.respond = () => {
			return new Promise((resolve) => {
				respond = resolve;
			});
		};
		const onDeleted = vi.fn();
		const { user, rerender } = renderWithApp(() => (
			<PostActionMenu postId={postId} onDeleted={onDeleted} />
		));

		const dialog = await openConfirm(user);
		await user.click(within(dialog).getByRole("button", { name: "削除する" }));
		await waitFor(() => expect(server.requests).toHaveLength(1));
		rerender(() => null);
		respond(new Response(null, { status: 204 }));

		expect(await findNotification("削除しました。")).toBeVisible();
		expect(onDeleted).not.toHaveBeenCalled();
	});
});
