import { expect, postCard, test } from "../support/test";

const label = (n: number) => {
	return `ページの投稿 ${String(n).padStart(2, "0")}`;
};

test("タイムラインは 20 件ずつ読み、下までスクロールすると 21 件目が出る", async ({
	app,
	screen,
	services,
	createUser,
	signIn,
}) => {
	const me = await createUser();
	await services.supabase.insertRows(
		"posts",
		Array.from({ length: 21 }, (_, i) => {
			return {
				user_id: me.id,
				content: label(i + 1),
				created_at: new Date(Date.UTC(2026, 0, 1, 0, i + 1)).toISOString(),
			};
		}),
	);
	await signIn(me);

	await app.open("/");
	await expect(postCard(screen, label(21))).toBeVisible();
	await expect(postCard(screen, label(2))).toHaveCount(1);
	await expect(postCard(screen, label(1))).toHaveCount(0);

	await screen.scrollTo("bottom");

	await expect(postCard(screen, label(1))).toBeVisible();
	await expect(screen.getByRole("article")).toHaveCount(21);
});

test("フォロワー一覧は 50 人ずつ読み、下までスクロールすると 51 人目が出る", async ({
	app,
	screen,
	services,
	createUser,
	signIn,
}) => {
	const me = await createUser();
	const followers = await Promise.all(Array.from({ length: 51 }, () => createUser()));
	await services.supabase.insertRows(
		"follows",
		followers.map((follower, i) => {
			return {
				follower_id: follower.id,
				followee_id: me.id,
				created_at: new Date(Date.UTC(2026, 0, 1, 0, i + 1)).toISOString(),
			};
		}),
	);
	await signIn(me);

	await app.open(`/profile/${me.id}/follows`);
	const panel = screen.getByRole("tabpanel");
	await expect(panel.getByText(`@${followers[49]!.username}`)).toBeVisible();
	await expect(panel.getByText(`@${followers[50]!.username}`)).toHaveCount(0);

	await screen.scrollTo("bottom");

	await expect(panel.getByText(`@${followers[50]!.username}`)).toBeVisible();
});
