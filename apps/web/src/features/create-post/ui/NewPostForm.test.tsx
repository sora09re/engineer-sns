import { screen, waitFor } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vite-plus/test";

import { findNotification, renderWithApp, server } from "@/shared/testing";

import { NewPostForm } from "./NewPostForm";

vi.mock("@/shared/api/http", () => import("@/shared/testing"));

const setup = (props: Parameters<typeof NewPostForm>[0]) => {
	return renderWithApp(() => <NewPostForm {...props} />);
};

describe("NewPostForm", () => {
	it("親投稿がなければ、本文を投稿として送り、送れたら空にする", async () => {
		const onPosted = vi.fn();
		const { user } = setup({ onPosted });

		await user.type(screen.getByPlaceholderText("今どうしてる？"), "こんにちは");
		await user.click(screen.getByRole("button", { name: "投稿する" }));

		await waitFor(() => expect(onPosted).toHaveBeenCalledOnce());
		expect(server.requests).toEqual([
			{ method: "POST", path: "/api/posts", body: { content: "こんにちは" } },
		]);
		expect(screen.getByPlaceholderText("今どうしてる？")).toHaveValue("");
	});

	it("親投稿があれば、本文をその投稿へのコメントとして送る", async () => {
		const onPosted = vi.fn();
		const { user } = setup({ parentPostId: "parent-id", onPosted });

		await user.type(screen.getByPlaceholderText("コメント"), "いいですね");
		await user.click(screen.getByRole("button", { name: "コメントする" }));

		await waitFor(() => expect(onPosted).toHaveBeenCalledOnce());
		expect(server.requests).toEqual([
			{ method: "POST", path: "/api/posts/parent-id/comments", body: { content: "いいですね" } },
		]);
		expect(screen.getByPlaceholderText("コメント")).toHaveValue("");
	});

	it("本文が空白だけのあいだは送れない", async () => {
		const { user } = setup({ parentPostId: "parent-id" });
		const button = screen.getByRole("button", { name: "コメントする" });

		expect(button).toBeDisabled();
		await user.type(screen.getByPlaceholderText("コメント"), "  \n ");
		expect(button).toBeDisabled();
		await user.type(screen.getByPlaceholderText("コメント"), "a");
		expect(button).toBeEnabled();
	});

	it.each(["Meta", "Control"])(
		"%s+Enter で本文を投稿として送り、送れたら空にする",
		async (modifier) => {
			const onPosted = vi.fn();
			const { user } = setup({ onPosted });

			await user.type(screen.getByPlaceholderText("今どうしてる？"), "こんにちは");
			await user.keyboard(`{${modifier}>}{Enter}{/${modifier}}`);

			await waitFor(() => expect(onPosted).toHaveBeenCalledOnce());
			expect(server.requests).toEqual([
				{ method: "POST", path: "/api/posts", body: { content: "こんにちは" } },
			]);
			expect(screen.getByPlaceholderText("今どうしてる？")).toHaveValue("");
		},
	);

	it("Enter だけでは送らず改行する", async () => {
		const { user } = setup({});

		await user.type(screen.getByPlaceholderText("今どうしてる？"), "一行目{Enter}");

		expect(server.requests).toEqual([]);
		expect(screen.getByPlaceholderText("今どうしてる？")).toHaveValue("一行目\n");
	});

	it("本文が空白だけなら Meta+Enter でも送らない", async () => {
		const { user } = setup({});

		await user.type(screen.getByPlaceholderText("今どうしてる？"), "  ");
		await user.keyboard("{Meta>}{Enter}{/Meta}");

		expect(server.requests).toEqual([]);
	});

	it("送れなかったら本文を残す", async () => {
		server.respond = () => Response.json({}, { status: 500 });
		const onPosted = vi.fn();
		const { user } = setup({ onPosted });

		await user.type(screen.getByPlaceholderText("今どうしてる？"), "残る本文");
		await user.click(screen.getByRole("button", { name: "投稿する" }));

		await waitFor(() => expect(server.requests).toHaveLength(1));
		await waitFor(() => expect(screen.getByRole("button", { name: "投稿する" })).toBeEnabled());
		expect(onPosted).not.toHaveBeenCalled();
		expect(screen.getByPlaceholderText("今どうしてる？")).toHaveValue("残る本文");
	});

	it("送っているあいだに外れたら、送れても onPosted を呼ばず、開き直したフォームの本文も消さない", async () => {
		let respond: (response: Response) => void = () => {};
		server.respond = () => {
			return new Promise((resolve) => {
				respond = resolve;
			});
		};
		const first = vi.fn();
		const second = vi.fn();
		const { user, rerender } = setup({ onPosted: first });
		await user.type(screen.getByPlaceholderText("今どうしてる？"), "前の本文");
		await user.click(screen.getByRole("button", { name: "投稿する" }));
		await waitFor(() => expect(server.requests).toHaveLength(1));

		await findNotification("投稿中...");
		rerender(() => null);
		rerender(() => <NewPostForm onPosted={second} />);
		await user.type(screen.getByPlaceholderText("今どうしてる？"), "新しい本文");
		respond(Response.json({}, { status: 201 }));

		await waitFor(() => {
			expect(screen.queryByText("投稿中...")).not.toBeInTheDocument();
		});
		expect(first).not.toHaveBeenCalled();
		expect(second).not.toHaveBeenCalled();
		expect(screen.getByPlaceholderText("今どうしてる？")).toHaveValue("新しい本文");
	});
});
