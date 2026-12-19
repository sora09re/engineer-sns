import { useQuery } from "@tanstack/solid-query";
import {
	createMemoryHistory,
	createRootRoute,
	createRouter,
	RouterProvider,
} from "@tanstack/solid-router";
import { screen, waitFor } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vite-plus/test";

import { type PostView, queryKeys } from "@/shared/api";
import { findNotification, makePost, renderWithApp, server } from "@/shared/testing";

import { PostActionsButtonGroup } from "./PostActionsButtonGroup";

vi.mock("@/shared/api/http", () => import("@/shared/testing"));

const post = makePost({ commentCount: 3 });

let fetched = false;

const StalledRefetch = (props: { post: PostView }) => {
	useQuery(() => ({
		queryKey: queryKeys.posts.detail(props.post.id),
		queryFn: () => {
			if (fetched) {
				return new Promise<never>(() => {});
			}
			fetched = true;
			return props.post;
		},
	}));
	return null;
};

const setup = (target: PostView = post) => {
	fetched = false;
	const router = createRouter({
		routeTree: createRootRoute({
			component: () => {
				return (
					<>
						<StalledRefetch post={target} />
						<PostActionsButtonGroup post={target} />
					</>
				);
			},
		}),
		history: createMemoryHistory({ initialEntries: ["/"] }),
	});
	return renderWithApp(() => <RouterProvider router={router} />);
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

	it("いいねできなかったら、取り直しを待たずに知らせて元に戻す", async () => {
		server.respond = () => Response.json({ message: "いいねできません。" }, { status: 500 });
		const { user } = setup();

		await user.click(await screen.findByRole("button", { name: "いいね" }));

		expect(await findNotification("いいねできません。")).toBeVisible();
		const like = screen.getByRole("button", { name: "いいね" });
		expect(like).toHaveAttribute("aria-pressed", "false");
		expect(like.textContent).toBe("0");
	});

	it("いいね済みで「いいねを取り消す」を押すと、応答を待たずに戻して数を 1 減らし、取り消しを送る", async () => {
		server.respond = () => new Promise<Response>(() => {});
		const { user } = setup(makePost({ isLiked: true, likeCount: 1 }));

		await user.click(await screen.findByRole("button", { name: "いいねを取り消す" }));

		const like = await screen.findByRole("button", { name: "いいね" });
		expect(like).toHaveAttribute("aria-pressed", "false");
		expect(like.textContent).toBe("0");
		await waitFor(() => {
			expect(server.requests).toEqual([{ method: "DELETE", path: `/api/posts/${post.id}/like` }]);
		});
	});

	it("送っているあいだにもう一度押しても、送るのは 1 回だけ", async () => {
		server.respond = () => new Promise<Response>(() => {});
		const { user } = setup();

		await user.click(await screen.findByRole("button", { name: "いいね" }));
		await user.click(await screen.findByRole("button", { name: "いいねを取り消す" }));

		await waitFor(() => expect(server.requests).toHaveLength(1));
		await new Promise((resolve) => setTimeout(resolve, 50));
		expect(server.requests).toEqual([{ method: "PUT", path: `/api/posts/${post.id}/like` }]);
		expect(screen.getByRole("button", { name: "いいねを取り消す" }).textContent).toBe("1");
	});
});
