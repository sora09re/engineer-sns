import { setTimeout } from "node:timers/promises";

import type { Browser } from "@e2e-dev/web";

import { expect, postCard, respondNotFoundFrom, test } from "../support/test";

const userRow = (browser: Browser, username: string) => {
	return browser.locator('[role="tabpanel"] > *').filter({ hasText: `@${username}` });
};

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
	const followeeCount = screen.getByRole("link", /フォロー中/);
	await expect(followeeCount).toHaveText("1 フォロー中");
	await followeeCount.click();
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

	await app.open(`/profile/${me.id}`);
	await expect(screen.getByRole("link", /フォロー中/)).toHaveText("0 フォロー中");

	await app.open("/");
	await expect(browser).toHaveTitle("ホーム | Engineer-SNS");
	await expect(screen.getByPlaceholder("今どうしてる？")).toBeVisible();
	await expect(postCard(screen, otherPost)).toHaveCount(0);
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

test("フォロー一覧では他人の行からフォローと解除ができ、自分の行にはボタンが出ない", async ({
	app,
	browser,
	services,
	createUser,
	signIn,
}) => {
	const me = await createUser();
	const owner = await createUser();
	const third = await createUser();
	await services.supabase.insertRows("follows", [
		{ follower_id: me.id, followee_id: owner.id },
		{ follower_id: third.id, followee_id: owner.id },
	]);
	await signIn(me);

	await app.open(`/profile/${owner.id}/follows?tab=followers`);
	await expect(browser).toHaveTitle("フォロー | Engineer-SNS");

	const meRow = userRow(browser, me.username);
	const thirdRow = userRow(browser, third.username);
	await expect(meRow).toBeVisible();
	await expect(meRow.getByRole("button", /フォロー/)).toHaveCount(0);

	await thirdRow.getByRole("button", "フォロー").click();
	await expect(thirdRow.getByRole("button", /フォロー中|フォロー解除/)).toBeVisible();
	await expect(browser).toHaveURL(new RegExp(`/profile/${owner.id}/follows\\?tab=followers$`));

	await browser.reload();
	const unfollow = thirdRow.getByRole("button", /フォロー中|フォロー解除/);
	await expect(unfollow).toBeVisible();
	await unfollow.hover();
	await expect(unfollow).toHaveText("フォロー解除");
	await unfollow.click();
	await expect(thirdRow.getByRole("button", "フォロー")).toBeVisible();
	await expect(browser).toHaveURL(new RegExp(`/profile/${owner.id}/follows\\?tab=followers$`));

	await browser.reload();
	await expect(thirdRow.getByRole("button", "フォロー")).toBeVisible();
});

test("検索はコメントを除外し、大文字小文字を区別せず投稿・username・bio を探せる", async ({
	app,
	screen,
	browser,
	services,
	createUser,
	signIn,
}) => {
	const suffix = crypto.randomUUID().slice(0, 8);
	const parentToken = `TopMix_${suffix}`;
	const commentToken = `ReplyOnly_${suffix}`;
	const bioToken = `SolidBio_${suffix}`;
	const me = await createUser();
	const target = await createUser({
		name: "検索対象ユーザー",
		bio: `SolidBuilder ${bioToken}`,
	});
	const parentId = crypto.randomUUID();
	const parentContent = `親投稿 ${parentToken}`;
	const commentContent = `コメント ${parentToken} ${commentToken}`;
	await services.supabase.insertRows("posts", [
		{ id: parentId, user_id: target.id, content: parentContent },
	]);
	await services.supabase.insertRows("posts", [
		{ user_id: target.id, content: commentContent, parent_post_id: parentId },
	]);
	await signIn(me);

	await app.open("/search");
	const input = screen.getByPlaceholder("キーワード検索");

	const commentSearchDone = browser.waitForResponse((response) => {
		if (response.request.method !== "GET") {
			return false;
		}
		const url = new URL(response.request.url);
		return url.pathname === "/api/posts/search" && url.searchParams.get("q") === commentToken;
	});
	await input.fill(commentToken);
	await commentSearchDone;
	await expect(browser).toHaveURL(new RegExp(`/search\\?q=${commentToken}$`));
	await expect(postCard(screen, commentToken)).toHaveCount(0);

	await input.fill(parentToken.toUpperCase());
	await expect(postCard(screen, parentContent)).toBeVisible();
	await expect(postCard(screen, commentToken)).toHaveCount(0);

	await screen.getByRole("tab", "ユーザー").click();
	const panel = screen.getByRole("tabpanel");
	await expect(panel.getByText(`@${target.username}`)).toHaveCount(0);

	await input.fill(target.username.toUpperCase());
	await expect(panel.getByText(`@${target.username}`)).toBeVisible();

	await app.open("/search?tab=user");
	await screen.getByPlaceholder("キーワード検索").fill(bioToken.toUpperCase());
	await expect(screen.getByRole("tabpanel").getByText(`@${target.username}`)).toBeVisible();
});

test("検索は前後空白を除いて 300ms 後に反映され、外部遷移時は進行中の入力を破棄して URL に同期する", async ({
	app,
	screen,
	browser,
	services,
	createUser,
	signIn,
}) => {
	const suffix = crypto.randomUUID().slice(0, 8);
	const kw1 = `kw1_${suffix}`;
	const kwDraft = `draft_${suffix}`;
	const me = await createUser();
	await services.supabase.insertRows("posts", [{ user_id: me.id, content: `検索対象 ${kw1}` }]);
	await signIn(me);

	const recordedQueries: (string | null)[] = [];
	await browser.route({ method: "GET", url: /\/api\/posts\/search(\?.*)?$/ }, (route) => {
		recordedQueries.push(new URL(route.request.url).searchParams.get("q"));
		return route.continue();
	});

	await app.open("/search");
	const input = screen.getByPlaceholder("キーワード検索");

	await input.fill(`  ${kw1}  `);
	await expect(browser).toHaveURL(new RegExp(`/search\\?q=${kw1}$`));
	await expect(postCard(screen, kw1)).toBeVisible();
	expect(recordedQueries).toContain(kw1);
	expect(recordedQueries).not.toContain(`  ${kw1}  `);

	await input.fill(kwDraft);
	await screen.getByRole("navigation").getByRole("link", "検索").click();
	await setTimeout(450);

	await expect(input).toHaveValue("");
	await expect(browser).toHaveURL(/\/search$/);
	expect(recordedQueries).not.toContain(kwDraft);

	await browser.back();
	await expect(browser).toHaveURL(new RegExp(`/search\\?q=${kw1}$`));
	await expect(input).toHaveValue(kw1);
	await expect(postCard(screen, kw1)).toBeVisible();
});

test("検索の tab クエリが不正なときは投稿タブにフォールバックする", async ({
	app,
	screen,
	services,
	createUser,
	signIn,
}) => {
	const keyword = `invalidtab_${crypto.randomUUID().slice(0, 8)}`;
	const me = await createUser();
	await services.supabase.insertRows("posts", [
		{ user_id: me.id, content: `不正タブの投稿 ${keyword}` },
	]);
	await signIn(me);

	await app.open(`/search?q=${keyword}&tab=invalid`);

	await expect(screen.getByRole("tab", "投稿")).toHaveAttribute("aria-selected", "true");
	await expect(screen.getByRole("tab", "ユーザー")).toHaveAttribute("aria-selected", "false");
	await expect(screen.getByPlaceholder("キーワード検索")).toHaveValue(keyword);
	await expect(postCard(screen, keyword)).toBeVisible();
});
