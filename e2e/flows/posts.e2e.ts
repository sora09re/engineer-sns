import type { Screen } from "e2e";

import { expect, notification, postCard, respondNotFoundFrom, test } from "../support/test";

test.beforeEach(async ({ app, browser, createUser, signIn }) => {
	await signIn(await createUser());
	await app.open("/");
	await expect(browser).toHaveTitle("ホーム | Engineer-SNS");
});

const uniqueText = (label: string) => {
	return `${label} ${crypto.randomUUID().slice(0, 8)}`;
};

const postFromHome = async (screen: Screen, label: string) => {
	const content = uniqueText(label);
	const form = screen.getByRole("main");
	await form.getByPlaceholder("今どうしてる？").fill(content);
	await form.getByRole("button", "投稿する").click();
	await expect(notification(screen, "投稿に成功しました！")).toBeVisible();
	return content;
};

test("ホームのフォームから投稿するとタイムラインに出る", async ({ screen }) => {
	const content = uniqueText("ホームから投稿");
	const form = screen.getByRole("main");

	await form.getByPlaceholder("今どうしてる？").fill(content);
	await form.getByRole("button", "投稿する").click();

	await expect(notification(screen, "投稿に成功しました！")).toBeVisible();
	await expect(postCard(screen, content)).toBeVisible();
	await expect(form.getByPlaceholder("今どうしてる？")).toHaveValue("");
});

test("サイドバーのボタンからモーダルで投稿できる", async ({ screen }) => {
	const content = uniqueText("モーダルから投稿");

	await screen.getByRole("navigation").getByRole("button", "投稿する").click();
	const dialog = screen.getByRole("dialog");
	await expect(dialog).toBeVisible();
	await dialog.getByPlaceholder("今どうしてる？").fill(content);
	await dialog.getByRole("button", "投稿する").click();

	await expect(dialog).toBeHidden();
	await expect(postCard(screen, content)).toBeVisible();
});

test("コードブロックはハイライトして表示する", async ({ screen, browser }) => {
	const content = uniqueText("コード");
	const form = screen.getByRole("main");

	await form
		.getByPlaceholder("今どうしてる？")
		.fill(`${content}\n\`\`\`ts\nconst answer: number = 42;\n\`\`\``);
	await form.getByRole("button", "投稿する").click();

	const code = `article:has-text(${JSON.stringify(content)}) pre`;
	await expect(browser.locator(code)).toContainText("const answer: number = 42;");
	expect(await browser.locator(`${code} span`).count()).toBeGreaterThan(1);
});

test("投稿のカードの中のコードやメニューやいいねを押しても、投稿の詳細には行かない", async ({
	screen,
	browser,
}) => {
	const content = uniqueText("カードの中の操作");
	const form = screen.getByRole("main");
	await form.getByPlaceholder("今どうしてる？").fill(`${content}\n\`\`\`ts\nconst x = 1;\n\`\`\``);
	await form.getByRole("button", "投稿する").click();
	const card = postCard(screen, content);

	await browser.locator(`article:has-text(${JSON.stringify(content)}) pre`).click();
	await card.getByRole("button", "投稿メニュー").click();
	await screen.getByRole("menuitem", "削除").click();
	await screen.getByRole("dialog").getByRole("button", "キャンセル").click();
	await expect(screen.getByRole("dialog")).toHaveCount(0);
	await card.getByRole("button", "いいね").click();
	await expect(card.getByRole("button", "いいねを取り消す")).toHaveText("1");

	await expect(browser).toHaveURL(/\/$/);
});

test("投稿のカードで投稿者の名前を押すとプロフィール、本文を押すと投稿の詳細に行く", async ({
	app,
	screen,
	browser,
}) => {
	const content = await postFromHome(screen, "カードの行き先");

	await postCard(screen, content).getByRole("link").first().click();
	await expect(browser).toHaveTitle("プロフィール | Engineer-SNS");
	await expect(browser).toHaveURL(/\/profile\/[0-9a-f-]+$/);

	await app.open("/");
	await postCard(screen, content).getByText(content).click();
	await expect(browser).toHaveURL(/\/posts\/[0-9a-f-]+$/);
});

test("いいねを付けて外せる。再読み込みしても残る", async ({ screen, browser }) => {
	const content = await postFromHome(screen, "いいね");
	const card = postCard(screen, content);

	await card.getByRole("button", "いいね").click();
	await expect(card.getByRole("button", "いいねを取り消す")).toHaveText("1");

	await browser.reload();
	await expect(card.getByRole("button", "いいねを取り消す")).toHaveText("1");

	await card.getByRole("button", "いいねを取り消す").click();
	await expect(card.getByRole("button", "いいね")).toHaveText("0");
});

test("投稿の詳細でコメントすると、コメント一覧とコメント数に反映される", async ({
	app,
	screen,
	browser,
}) => {
	const content = await postFromHome(screen, "コメントされる投稿");
	const comment = uniqueText("コメント");

	await postCard(screen, content).getByText(content).click();
	await expect(browser).toHaveURL(/\/posts\/[0-9a-f-]+$/);
	await expect(browser).toHaveTitle("投稿 | Engineer-SNS");

	await screen.getByPlaceholder("コメント").fill(comment);
	await screen.getByRole("button", "コメントする").click();
	await expect(notification(screen, "コメントに成功しました！")).toBeVisible();
	await expect(postCard(screen, comment)).toBeVisible();

	await app.open("/");
	await expect(browser).toHaveTitle("ホーム | Engineer-SNS");
	await expect(postCard(screen, content).getByRole("link", "コメント")).toHaveText("1");
});

test("自分の投稿はメニューから削除できる", async ({ screen }) => {
	const content = await postFromHome(screen, "削除する投稿");

	await postCard(screen, content).getByRole("button", "投稿メニュー").click();
	await screen.getByRole("menuitem", "削除").click();
	await screen.getByRole("dialog").getByRole("button", "削除する").click();

	await expect(notification(screen, "削除しました。")).toBeVisible();
	await expect(postCard(screen, content)).toHaveCount(0);
});

test("投稿の詳細で投稿を削除すると、前のページに戻る", async ({ screen, browser }) => {
	const content = await postFromHome(screen, "詳細で削除する投稿");
	await postCard(screen, content).getByText(content).click();
	await expect(browser).toHaveTitle("投稿 | Engineer-SNS");

	await postCard(screen, content).getByRole("button", "投稿メニュー").click();
	await screen.getByRole("menuitem", "削除").click();
	await screen.getByRole("dialog").getByRole("button", "削除する").click();

	await expect(notification(screen, "削除しました。")).toBeVisible();
	await expect(browser).toHaveTitle("ホーム | Engineer-SNS");
	await expect(postCard(screen, content)).toHaveCount(0);
});

test("前のページがないとき、投稿の詳細で投稿を削除するとタイムラインに行く", async ({
	app,
	screen,
	browser,
}) => {
	const content = await postFromHome(screen, "直接開いて削除する投稿");
	await postCard(screen, content).getByText(content).click();
	await expect(browser).toHaveTitle("投稿 | Engineer-SNS");
	await app.open(await browser.url());

	await postCard(screen, content).getByRole("button", "投稿メニュー").click();
	await screen.getByRole("menuitem", "削除").click();
	await screen.getByRole("dialog").getByRole("button", "削除する").click();

	await expect(browser).toHaveURL(/\/$/);
	await expect(browser).toHaveTitle("ホーム | Engineer-SNS");
	await expect(postCard(screen, content)).toHaveCount(0);
});

test("投稿の詳細の「戻る」で、開く前のページに戻る", async ({ screen, browser }) => {
	const content = await postFromHome(screen, "プロフィールから開く投稿");
	await screen.getByRole("navigation").getByRole("link", "プロフィール").click();
	await expect(browser).toHaveTitle("プロフィール | Engineer-SNS");
	await postCard(screen, content).getByText(content).click();
	await expect(browser).toHaveTitle("投稿 | Engineer-SNS");

	await screen.getByRole("button", "戻る").click();

	await expect(browser).toHaveTitle("プロフィール | Engineer-SNS");
});

test("共有された投稿を新しいタブで開くと、「戻る」でタイムラインに行く", async ({
	screen,
	browser,
}) => {
	const content = await postFromHome(screen, "共有される投稿");
	await postCard(screen, content).getByText(content).click();
	await expect(browser).toHaveTitle("投稿 | Engineer-SNS");
	const url = await browser.url();
	await browser.newTab();
	await browser.goto(url);
	await expect(browser).toHaveTitle("投稿 | Engineer-SNS");

	await screen.getByRole("button", "戻る").click();

	await expect(browser).toHaveURL(/\/$/);
	await expect(browser).toHaveTitle("ホーム | Engineer-SNS");
});

test("投稿の詳細でコメントを削除しても、詳細のページに残る", async ({ screen, browser }) => {
	const content = await postFromHome(screen, "コメントを消す投稿");
	const comment = uniqueText("消すコメント");
	await postCard(screen, content).getByText(content).click();
	await screen.getByPlaceholder("コメント").fill(comment);
	await screen.getByRole("button", "コメントする").click();
	await expect(postCard(screen, comment)).toBeVisible();

	await postCard(screen, comment).getByRole("button", "投稿メニュー").click();
	await screen.getByRole("menuitem", "削除").click();
	await screen.getByRole("dialog").getByRole("button", "削除する").click();

	await expect(notification(screen, "削除しました。")).toBeVisible();
	await expect(postCard(screen, comment)).toHaveCount(0);
	await expect(browser).toHaveTitle("投稿 | Engineer-SNS");
	await expect(postCard(screen, content)).toBeVisible();
});

test("存在しない投稿は 404 を表示する", async ({ app, screen, browser }) => {
	await app.open("/posts/00000000-0000-0000-0000-000000000000");

	await expect(screen.getByText("ページが見つかりません。")).toBeVisible();
	await screen.getByRole("link", "ホームへ戻る").click();
	await expect(browser).toHaveTitle("ホーム | Engineer-SNS");
});

test("開いたあとに投稿を取り直して 404 になると、見つからないと表示する", async ({
	screen,
	browser,
}) => {
	const content = await postFromHome(screen, "取り直すと消えている投稿");
	await postCard(screen, content).getByText(content).click();
	await expect(browser).toHaveTitle("投稿 | Engineer-SNS");
	const postId = new URL(await browser.url()).pathname.split("/").at(-1);

	await respondNotFoundFrom(browser, `/api/posts/${postId}`);
	await screen.getByPlaceholder("コメント").fill("取り直すきっかけのコメント");
	await screen.getByRole("button", "コメントする").click();

	await expect(screen.getByText("ページが見つかりません。")).toBeVisible();
});
