import { screen, waitFor } from "@solidjs/testing-library";
import { useQuery } from "@tanstack/solid-query";
import { createSignal, flush } from "solid-js";
import { describe, expect, it, vi } from "vite-plus/test";

import { queryKeys, type UserView } from "@/shared/api";
import { findNotification, renderWithApp, server } from "@/shared/testing";

import { FollowButton } from "./FollowButton";

vi.mock("@/shared/api/http", () => import("@/shared/testing"));

const userId = "00000000-0000-0000-0000-000000000001" as UserView["id"];

const noContent = () => {
	return new Response(null, { status: 204 });
};

const setup = (initial: UserView["relation"]) => {
	const [relation, setRelation] = createSignal(initial);
	const rendered = renderWithApp(() => (
		<FollowButton user={{ id: userId, relation: relation() }} />
	));
	return {
		...rendered,
		relate: (next: UserView["relation"]) => {
			setRelation(next);
			flush();
		},
	};
};

describe("FollowButton", () => {
	it("フォローしていなければ、何も問い合わせずに「フォロー」を出し、押すとフォローを送る", async () => {
		server.respond = noContent;
		const { user } = setup("notFollowing");

		const follow = screen.getByRole("button", { name: "フォロー" });
		expect(follow).toBeEnabled();
		expect(server.requests).toEqual([]);

		await user.click(follow);

		await waitFor(() => {
			expect(server.requests).toEqual([{ method: "PUT", path: `/api/users/${userId}/follow` }]);
		});
	});

	it("フォローしていれば「フォロー中」を出し、押すとフォローの解除を送る", async () => {
		server.respond = noContent;
		const { user } = setup("following");

		await user.click(screen.getByRole("button", { name: "フォロー中" }));

		await waitFor(() => {
			expect(server.requests).toEqual([{ method: "DELETE", path: `/api/users/${userId}/follow` }]);
		});
	});

	it("フォロー中のボタンは、ホバーしているあいだだけ「フォロー解除」を出す", async () => {
		const { user } = setup("following");
		const following = screen.getByRole("button");

		await user.hover(following);
		expect(following).toHaveTextContent("フォロー解除");

		await user.unhover(following);
		expect(following).toHaveTextContent("フォロー中");
	});

	it("ホバーして解除し、ホバーせずにフォローし直すと「フォロー中」を出す", async () => {
		server.respond = noContent;
		const { user, relate } = setup("following");
		const following = screen.getByRole("button");

		await user.hover(following);
		await user.click(following);
		relate("notFollowing");
		await user.unhover(screen.getByRole("button", { name: "フォロー" }));
		relate("following");

		expect(screen.getByRole("button")).toHaveTextContent("フォロー中");
	});

	it("送っているあいだは、もう一度は押せない", async () => {
		server.respond = () => new Promise<Response>(() => {});
		const { user } = setup("notFollowing");
		const follow = screen.getByRole("button", { name: "フォロー" });

		await user.click(follow);

		await waitFor(() => expect(follow).toBeDisabled());
		await user.click(follow);
		expect(server.requests).toHaveLength(1);
	});

	it.each<UserView["relation"]>(["self", null])(
		"フォローできない関係（%s）なら、ボタンを出さない",
		(relation) => {
			setup(relation);

			expect(screen.queryByRole("button")).toBeNull();
		},
	);

	it("フォローできなかったら、取り直しを待たずに知らせて、また押せるようにする", async () => {
		let fetched = false;
		const StalledRefetch = () => {
			useQuery(() => ({
				queryKey: queryKeys.users.profile(userId),
				queryFn: () => {
					if (fetched) {
						return new Promise<never>(() => {});
					}
					fetched = true;
					return null;
				},
			}));
			return null;
		};
		server.respond = () => Response.json({ message: "フォローできません。" }, { status: 500 });
		const { user } = renderWithApp(() => (
			<>
				<StalledRefetch />
				<FollowButton user={{ id: userId, relation: "notFollowing" }} />
			</>
		));
		await waitFor(() => expect(fetched).toBe(true));

		await user.click(screen.getByRole("button", { name: "フォロー" }));

		expect(await findNotification("フォローできません。")).toBeVisible();
		expect(screen.getByRole("button", { name: "フォロー" })).toBeEnabled();
	});
});
