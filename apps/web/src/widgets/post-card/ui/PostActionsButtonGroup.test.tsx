import {
	createMemoryHistory,
	createRootRoute,
	createRouter,
	RouterProvider,
} from "@tanstack/react-router";
import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";

import type { PostType } from "@/shared/api";
import { renderWithApp, server } from "@/shared/testing";

import { PostActionsButtonGroup } from "./PostActionsButtonGroup";

vi.mock("@/shared/api/http", () => import("@/shared/testing"));

const post: PostType = {
	id: "00000000-0000-0000-0000-000000000001",
	comment_count: 3,
	like_count: 0,
	is_liked: false,
	can_delete: false,
	content: "投稿",
	created_at: "2026-01-01T00:00:00Z",
	parent_post_id: null,
	user_id: "00000000-0000-0000-0000-000000000002",
	users: {
		id: "00000000-0000-0000-0000-000000000002",
		bio: null,
		created_at: "2026-01-01T00:00:00Z",
		location: null,
		name: "Alice",
		profile_image_url: null,
		updated_at: "2026-01-01T00:00:00Z",
		username: "alice",
		website: null,
	},
};

const setup = () => {
	const router = createRouter({
		routeTree: createRootRoute({
			component: () => <PostActionsButtonGroup post={post} />,
		}),
		history: createMemoryHistory({ initialEntries: ["/"] }),
	});
	return renderWithApp(<RouterProvider router={router} />);
};

describe("PostActionsButtonGroup", () => {
	it("コメントは投稿の詳細へのリンクひとつで、ボタンの中に入れない", async () => {
		setup();

		const comment = await screen.findByRole("link", { name: "コメント" });
		expect(comment).toHaveAttribute("href", `/posts/${post.id}`);
		expect(screen.queryByRole("button", { name: "コメント" })).toBeNull();
	});

	it("「いいね」を押すと、応答を待たずに押した状態にして数を 1 増やし、いいねを送る", async () => {
		server.respond = () => new Promise<Response>(() => {});
		const { user } = setup();

		await user.click(await screen.findByRole("button", { name: "いいね" }));

		const liked = await screen.findByRole("button", { name: "いいねを取り消す" });
		expect(liked).toHaveAttribute("aria-pressed", "true");
		expect(liked.textContent).toBe("1");
		await waitFor(() => {
			expect(server.requests).toEqual([{ method: "PUT", path: `/api/posts/${post.id}/like` }]);
		});
	});
});
