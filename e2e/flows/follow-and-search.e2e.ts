import { expect, postCard, respondNotFoundFrom, test } from "../support/test";

test("フォローするとフォロワー数とタイムラインに反映され、解除すると戻る", async ({
	app,
	screen,
	browser,
	services,
	createUser,
	signIn,
}) => {
	const me = await createUser();
	const other = await createUser({ name: "フォローされる人" });
	const otherPost = `フォローされる人の投稿 ${crypto.randomUUID().slice(0, 8)}`;
	await services.supabase.insertRows("posts", [{ user_id: other.id, content: otherPost }]);
	await signIn(me);

	await app.open("/");
	await expect(browser).toHaveTitle("ホーム | Engineer-SNS");
	await expect(postCard(screen, otherPost)).toHaveCount(0);

	await app.open(`/profile/${other.id}`);
	const followerCount = screen.getByRole("link", /フォロワー/);
	await expect(followerCount).toHaveText("0 フォロワー");

	await screen.getByRole("button", "フォロー").click();
	await expect(screen.getByRole("button", /フォロー中|フォロー解除/)).toBeVisible();
	await expect(followerCount).toHaveText("1 フォロワー");

	await followerCount.click();
	await expect(browser).toHaveTitle("フォロー | Engineer-SNS");
	await expect(screen.getByRole("tabpanel").getByText(`@${me.username}`)).toBeVisible();

	await app.open(`/profile/${me.id}`);
	await screen.getByRole("link", /フォロー中/).click();
	await expect(browser).toHaveTitle("フォロー | Engineer-SNS");
	await expect(screen.getByRole("tabpanel").getByText(`@${other.username}`)).toBeVisible();
	await app.open(await browser.url());
	await expect(screen.getByRole("tabpanel").getByText(`@${other.username}`)).toBeVisible();

	await app.open("/");
	await expect(postCard(screen, otherPost)).toBeVisible();

	await app.open(`/profile/${other.id}`);
	const unfollow = screen.getByRole("button", /フォロー中|フォロー解除/);
	await unfollow.hover();
	await expect(unfollow).toHaveText("フォロー解除");
	await unfollow.click();
	await expect(screen.getByRole("button", "フォロー")).toBeVisible();
	await expect(followerCount).toHaveText("0 フォロワー");
});

test("キーワードで投稿とユーザーを検索できる", async ({
	app,
	screen,
	browser,
	services,
	createUser,
	signIn,
}) => {
	const keyword = `kw${crypto.randomUUID().slice(0, 8)}`;
	const me = await createUser();
	const author = await createUser({ name: `著者 ${keyword}` });
	await services.supabase.insertRows("posts", [
		{ user_id: author.id, content: `検索される投稿 ${keyword}` },
	]);
	await signIn(me);

	await app.open("/search");
	await expect(browser).toHaveTitle("検索 | Engineer-SNS");
	await screen.getByPlaceholder("キーワード検索").fill(keyword);

	await expect(postCard(screen, `検索される投稿 ${keyword}`)).toBeVisible();

	await screen.getByRole("tab", "ユーザー").click();
	await expect(screen.getByRole("tabpanel").getByText(`@${author.username}`)).toBeVisible();
	await expect(screen.getByRole("tabpanel").getByText(`@${me.username}`)).toHaveCount(0);

	await screen.getByPlaceholder("キーワード検索").fill("");
	await expect(screen.getByRole("tabpanel").getByText(`@${author.username}`)).toHaveCount(0);
	await screen.getByRole("tab", "投稿").click();
	await expect(postCard(screen, `検索される投稿 ${keyword}`)).toHaveCount(0);
});

test("検索のキーワードとタブは URL に残り、結果から戻っても再読み込みしても消えない", async ({
	app,
	screen,
	browser,
	createUser,
	signIn,
}) => {
	const keyword = `kw${crypto.randomUUID().slice(0, 8)}`;
	const me = await createUser();
	const other = await createUser({ name: `検索される人 ${keyword}` });
	await signIn(me);
	await app.open("/search");
	await screen.getByPlaceholder("キーワード検索").fill(keyword);
	await screen.getByRole("tab", "ユーザー").click();
	await expect(browser).toHaveURL(new RegExp(`/search\\?q=${keyword}&tab=user$`));

	await screen.getByRole("tabpanel").getByText(`@${other.username}`).click();
	await expect(browser).toHaveTitle("プロフィール | Engineer-SNS");
	await browser.back();

	await expect(screen.getByPlaceholder("キーワード検索")).toHaveValue(keyword);
	await expect(screen.getByRole("tab", "ユーザー")).toHaveAttribute("aria-selected", "true");
	await expect(screen.getByRole("tabpanel").getByText(`@${other.username}`)).toBeVisible();

	await browser.reload();
	await expect(screen.getByPlaceholder("キーワード検索")).toHaveValue(keyword);
	await expect(screen.getByRole("tabpanel").getByText(`@${other.username}`)).toBeVisible();
});

test("ユーザーのカードでフォローを押してもプロフィールには行かず、カードを押すと行く", async ({
	app,
	screen,
	browser,
	createUser,
	signIn,
}) => {
	const keyword = `kw${crypto.randomUUID().slice(0, 8)}`;
	const me = await createUser();
	const other = await createUser({ name: `フォローされる人 ${keyword}` });
	await signIn(me);
	await app.open("/search");
	await screen.getByPlaceholder("キーワード検索").fill(keyword);
	await screen.getByRole("tab", "ユーザー").click();
	const panel = screen.getByRole("tabpanel");

	await panel.getByRole("button", "フォロー").click();
	await expect(panel.getByRole("button", /フォロー中|フォロー解除/)).toBeVisible();
	await expect(browser).toHaveTitle("検索 | Engineer-SNS");

	await panel.getByText(`@${other.username}`).click();
	await expect(browser).toHaveTitle("プロフィール | Engineer-SNS");
	await expect(browser).toHaveURL(new RegExp(`/profile/${other.id}$`));
});

test("存在しないユーザーのフォロー一覧は、空のタブではなく見つからないと表示する", async ({
	app,
	screen,
	createUser,
	signIn,
}) => {
	await signIn(await createUser());
	await app.open("/profile/00000000-0000-0000-0000-000000000000/follows");

	await expect(screen.getByText("ページが見つかりません。")).toBeVisible();
	await expect(screen.getByRole("tab", "フォロワー")).toHaveCount(0);
});

test("フォロー一覧を開いたあとにユーザーを取り直して 404 になると、見つからないと表示する", async ({
	app,
	screen,
	browser,
	services,
	createUser,
	signIn,
}) => {
	const me = await createUser();
	const other = await createUser();
	await services.supabase.insertRows("follows", [{ follower_id: other.id, followee_id: me.id }]);
	await signIn(me);
	await app.open(`/profile/${me.id}/follows`);
	await expect(screen.getByRole("tabpanel").getByText(`@${other.username}`)).toBeVisible();

	await respondNotFoundFrom(browser, `/api/users/${me.id}`);
	await screen.getByRole("tabpanel").getByRole("button", "フォロー").click();

	await expect(screen.getByText("ページが見つかりません。")).toBeVisible();
});
