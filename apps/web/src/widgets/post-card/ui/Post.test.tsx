import {
	createMemoryHistory,
	createRootRoute,
	createRouter,
	RouterProvider,
} from "@tanstack/solid-router";
import { screen, waitFor, within } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vite-plus/test";

import { makePost, renderWithApp } from "@/shared/testing";

import { Post } from "./Post";

vi.mock("@/shared/api/http", () => import("@/shared/testing"));

const post = makePost({ canDelete: true, content: "本文" });

const setup = () => {
	const router = createRouter({
		routeTree: createRootRoute({ component: () => <Post post={post} /> }),
		history: createMemoryHistory({ initialEntries: ["/"] }),
	});
	return { router, ...renderWithApp(() => <RouterProvider router={router} />) };
};

describe("Post", () => {
	it("本文を押すと投稿の詳細へ移る", async () => {
		const { router, user } = setup();

		await user.click(await screen.findByText("本文"));

		await waitFor(() => expect(router.state.location.pathname).toBe(`/posts/${post.id}`));
	});

	it("メニューと削除の確認の中を押しても、投稿の詳細へ移らない", async () => {
		const { router, user } = setup();

		await user.click(await screen.findByRole("button", { name: "投稿メニュー" }));
		await user.click(screen.getByRole("menu"));
		await user.click(screen.getByRole("menuitem", { name: "削除" }));
		const dialog = await screen.findByRole("dialog", { name: "投稿を削除しますか？" });
		await user.click(within(dialog).getByText("削除した投稿は元に戻せません。"));
		await user.click(dialog);

		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		expect(router.state.location.pathname).toBe("/");
	});
});
