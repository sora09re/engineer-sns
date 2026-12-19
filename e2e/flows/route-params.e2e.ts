import { expect, notification, postCard, test } from "../support/test";

const uniqueText = (label: string) => {
	return `${label} ${crypto.randomUUID().slice(0, 8)}`;
};

test("プロフィールから別のユーザーのプロフィールに移ると、表示とボタンがそのユーザーのものに替わる", async ({
	app,
	screen,
	browser,
	services,
	createUser,
	signIn,
}) => {
	const me = await createUser({ name: "自分" });
	const other = await createUser({ name: "他人" });
	const myPost = uniqueText("自分の投稿");
	const otherPost = uniqueText("他人の投稿");
	await services.supabase.insertRows("posts", [
		{ user_id: me.id, content: myPost },
		{ user_id: other.id, content: otherPost },
	]);
	await signIn(me);
	const main = screen.getByRole("main");

	const expectOtherProfile = async () => {
		await expect(browser).toHaveURL(new RegExp(`/profile/${other.id}$`));
		await expect(main.getByText(`@${other.username}`).first()).toBeVisible();
		await expect(main.getByText(`@${me.username}`)).toHaveCount(0);
		await expect(postCard(screen, otherPost)).toBeVisible();
		await expect(postCard(screen, myPost)).toHaveCount(0);
		await expect(main.getByRole("button", "フォロー")).toBeVisible();
		await expect(main.getByRole("button", "プロフィールを編集")).toHaveCount(0);
	};

	const expectMyProfile = async () => {
		await expect(browser).toHaveURL(new RegExp(`/profile/${me.id}$`));
		await expect(main.getByText(`@${me.username}`).first()).toBeVisible();
		await expect(main.getByText(`@${other.username}`)).toHaveCount(0);
		await expect(postCard(screen, myPost)).toBeVisible();
		await expect(postCard(screen, otherPost)).toHaveCount(0);
		await expect(main.getByRole("button", "プロフィールを編集")).toBeVisible();
		await expect(main.getByRole("button", "フォロー")).toHaveCount(0);
	};

	await app.open(`/profile/${other.id}`);
	await expect(browser).toHaveTitle("プロフィール | Engineer-SNS");
	await expect(main.getByText(other.name).first()).toBeVisible();
	await expectOtherProfile();

	await screen.getByRole("navigation").getByRole("link", "プロフィール").click();
	await expect(main.getByText(me.name).first()).toBeVisible();
	await expectMyProfile();

	await browser.back();
	await expect(main.getByText(other.name).first()).toBeVisible();
	await expectOtherProfile();

	await browser.forward();
	await expectMyProfile();
});

test("投稿の詳細でコメントを開くと、本文とコメント一覧がそのコメントのものに替わり、そこで返信するとそのコメントの子になる", async ({
	app,
	screen,
	browser,
	services,
	createUser,
	signIn,
}) => {
	const me = await createUser();
	const other = await createUser();
	const parentId = crypto.randomUUID();
	const commentId = crypto.randomUUID();
	const siblingId = crypto.randomUUID();
	const parent = uniqueText("親の投稿");
	const comment = uniqueText("開くコメント");
	const sibling = uniqueText("並びのコメント");
	const grandchild = uniqueText("孫のコメント");
	await services.supabase.insertRows("posts", [
		{ id: parentId, user_id: other.id, content: parent },
	]);
	await services.supabase.insertRows("posts", [
		{ id: commentId, user_id: other.id, content: comment, parent_post_id: parentId },
		{ id: siblingId, user_id: other.id, content: sibling, parent_post_id: parentId },
	]);
	await services.supabase.insertRows("posts", [
		{ user_id: other.id, content: grandchild, parent_post_id: commentId },
	]);
	await signIn(me);

	await app.open(`/posts/${parentId}`);
	await expect(browser).toHaveTitle("投稿 | Engineer-SNS");
	await expect(postCard(screen, parent)).toBeVisible();
	await expect(postCard(screen, comment)).toBeVisible();
	await expect(postCard(screen, sibling)).toBeVisible();
	await expect(postCard(screen, grandchild)).toHaveCount(0);

	await postCard(screen, comment).getByText(comment).click();

	await expect(browser).toHaveURL(new RegExp(`/posts/${commentId}$`));
	await expect(postCard(screen, comment)).toBeVisible();
	await expect(postCard(screen, grandchild)).toBeVisible();
	await expect(postCard(screen, parent)).toHaveCount(0);
	await expect(postCard(screen, sibling)).toHaveCount(0);

	const reply = uniqueText("返信");
	await screen.getByPlaceholder("コメント").fill(reply);
	await screen.getByRole("button", "コメントする").click();
	await expect(notification(screen, "コメントに成功しました！")).toBeVisible();
	await expect(postCard(screen, reply)).toBeVisible();

	await browser.reload();
	await expect(browser).toHaveURL(new RegExp(`/posts/${commentId}$`));
	await expect(postCard(screen, comment)).toBeVisible();
	await expect(postCard(screen, reply)).toBeVisible();

	await app.open(`/posts/${parentId}`);
	await expect(postCard(screen, comment)).toBeVisible();
	await expect(postCard(screen, reply)).toHaveCount(0);
});

test("フォロー一覧のタブを切り替えると URL と一覧が替わり、戻るとタブの切り替えを飛ばして前のページに戻る", async ({
	app,
	screen,
	browser,
	services,
	createUser,
	signIn,
}) => {
	const me = await createUser();
	const followee = await createUser();
	const follower = await createUser();
	await services.supabase.insertRows("follows", [
		{ follower_id: me.id, followee_id: followee.id },
		{ follower_id: follower.id, followee_id: me.id },
	]);
	await signIn(me);
	await app.open(`/profile/${me.id}`);
	await expect(browser).toHaveTitle("プロフィール | Engineer-SNS");

	await screen.getByRole("link", /フォロワー/).click();
	await expect(browser).toHaveTitle("フォロー | Engineer-SNS");
	await expect(browser).toHaveURL(new RegExp(`/profile/${me.id}/follows\\?tab=followers$`));
	const panel = screen.getByRole("tabpanel");
	await expect(panel.getByText(`@${follower.username}`)).toBeVisible();
	await expect(panel.getByText(`@${followee.username}`)).toHaveCount(0);

	await screen.getByRole("tab", "フォロー中").click();
	await expect(browser).toHaveURL(new RegExp(`/profile/${me.id}/follows\\?tab=followees$`));
	await expect(screen.getByRole("tab", "フォロー中")).toHaveAttribute("aria-selected", "true");
	await expect(panel.getByText(`@${followee.username}`)).toBeVisible();
	await expect(panel.getByText(`@${follower.username}`)).toHaveCount(0);

	await screen.getByRole("tab", "フォロワー").click();
	await expect(browser).toHaveURL(new RegExp(`/profile/${me.id}/follows\\?tab=followers$`));
	await expect(screen.getByRole("tab", "フォロワー")).toHaveAttribute("aria-selected", "true");
	await expect(panel.getByText(`@${follower.username}`)).toBeVisible();
	await expect(panel.getByText(`@${followee.username}`)).toHaveCount(0);

	await screen.getByRole("tab", "フォロー中").click();
	await expect(browser).toHaveURL(/tab=followees$/);

	await browser.back();

	await expect(browser).toHaveURL(new RegExp(`/profile/${me.id}$`));
	await expect(browser).toHaveTitle("プロフィール | Engineer-SNS");
});
