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
