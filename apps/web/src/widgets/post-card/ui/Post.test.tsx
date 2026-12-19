import { createRouter, memoryHistory } from "@solidjs/router";
import { screen, waitFor, within } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vite-plus/test";

import { makePost, renderWithApp } from "@/shared/testing";

import { Post } from "./Post";

vi.mock("@/shared/api/http", () => import("@/shared/testing"));

const post = makePost({ canDelete: true, content: "本文" });

const setup = () => {
	const history = memoryHistory("/");
	const Router = createRouter({
		routes: [
			{ path: "/", component: () => <Post post={post} /> },
			{ path: "/posts/:postId", component: () => <p>詳細</p> },
		],
		history,
	});
	return { history, ...renderWithApp(() => <Router />) };
};

describe("Post", () => {
	it("本文を押すと投稿の詳細へ移る", async () => {
		const { history, user } = setup();

		await user.click(await screen.findByText("本文"));

		await waitFor(() => expect(history.get()).toBe(`/posts/${post.id}`));
	});

	it("メニューと削除の確認の中を押しても、投稿の詳細へ移らない", async () => {
		const { history, user } = setup();

		await user.click(await screen.findByRole("button", { name: "投稿メニュー" }));
		await user.click(screen.getByRole("menu"));
		await user.click(screen.getByRole("menuitem", { name: "削除" }));
		const dialog = await screen.findByRole("dialog", { name: "投稿を削除しますか？" });
		await user.click(within(dialog).getByText("削除した投稿は元に戻せません。"));
		await user.click(dialog);

		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(history.get()).toBe("/");
	});
});
