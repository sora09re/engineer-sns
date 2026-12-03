import { MantineProvider } from "@mantine/core";
import {
	createMemoryHistory,
	createRootRoute,
	createRouter,
	RouterProvider,
} from "@tanstack/react-router";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";

import type { PostType } from "@/shared/api";

import { PostActionsButtonGroup } from "./PostActionsButtonGroup";

vi.mock("@/shared/api", () => {
	return {};
});
vi.mock("../api/useToggleLike", () => {
	return {
		useToggleLike: () => {
			return { isPending: false };
		},
	};
});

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

describe("PostActionsButtonGroup", () => {
	it("コメントは投稿の詳細へのリンクひとつで、ボタンの中に入れない", async () => {
		const router = createRouter({
			routeTree: createRootRoute({
				component: () => <PostActionsButtonGroup post={post} />,
			}),
			history: createMemoryHistory({ initialEntries: ["/"] }),
		});
		render(
			<MantineProvider>
				<RouterProvider router={router} />
			</MantineProvider>,
		);

		const comment = await screen.findByRole("link", { name: "コメント" });
		expect(comment).toHaveAttribute("href", `/posts/${post.id}`);
		expect(screen.queryByRole("button", { name: "コメント" })).toBeNull();
	});
});
