import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vite-plus/test";

import { renderWithApp, server } from "@/shared/testing";

import { FollowButton } from "./FollowButton";

vi.mock("@/shared/api/http", () => import("@/shared/testing"));

const userId = "00000000-0000-0000-0000-000000000001";

const setup = (user: { is_following: boolean; can_follow: boolean }) => {
	return renderWithApp(<FollowButton user={{ id: userId, ...user }} />);
};

describe("FollowButton", () => {
	it("フォローしていなければ、何も問い合わせずに「フォロー」を出し、押すとフォローを送る", async () => {
		const { user } = setup({ is_following: false, can_follow: true });

		const follow = screen.getByRole("button", { name: "フォロー" });
		expect(follow).toBeEnabled();
		expect(server.requests).toEqual([]);

		await user.click(follow);

		await waitFor(() => {
			expect(server.requests).toEqual([{ method: "PUT", path: `/api/users/${userId}/follow` }]);
		});
	});

	it("フォローしていれば「フォロー中」を出し、押すとフォローの解除を送る", async () => {
		const { user } = setup({ is_following: true, can_follow: true });

		await user.click(screen.getByRole("button", { name: "フォロー中" }));

		await waitFor(() => {
			expect(server.requests).toEqual([{ method: "DELETE", path: `/api/users/${userId}/follow` }]);
		});
	});

	it("送っているあいだは、もう一度は押せない", async () => {
		server.respond = () => new Promise<Response>(() => {});
		const { user } = setup({ is_following: false, can_follow: true });
		const follow = screen.getByRole("button", { name: "フォロー" });

		await user.click(follow);

		await waitFor(() => expect(follow).toBeDisabled());
		await user.click(follow);
		expect(server.requests).toHaveLength(1);
	});

	it("フォローできない相手には、ボタンを出さない", () => {
		setup({ is_following: false, can_follow: false });

		expect(screen.queryByRole("button")).toBeNull();
	});
});
