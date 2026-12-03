import { expect, test } from "../support/test";

test("未ログインならログインページに送られる", async ({ app, screen, browser }) => {
	await app.open("/");

	await expect(browser).toHaveURL(/\/auth\/signin$/);
	await expect(browser).toHaveTitle("ログイン | Engineer-SNS");
	await expect(screen.getByRole("button", "Githubでログイン")).toBeVisible();
});

test("ユーザーのないアカウントは新規ユーザー登録をしてからホームに進む", async ({
	app,
	screen,
	browser,
	createUser,
	signIn,
}) => {
	const user = await createUser({ withProfile: false });
	await signIn(user);

	await app.open("/");
	await expect(browser).toHaveURL(/\/auth\/new-user$/);
	await expect(browser).toHaveTitle("ユーザー新規登録 | Engineer-SNS");

	const submit = screen.getByRole("button", "送信");
	await expect(screen.getByRole("alert")).toHaveText("名前を入力してください。");
	await expect(submit).toBeDisabled();

	await screen.getByLabel("名前").fill("新規 太郎");
	await screen.getByLabel("ユーザーネーム").fill(user.username);
	await expect(screen.getByRole("alert")).toBeHidden();
	await screen.getByLabel("メールアドレス").fill(user.email);
	await screen.getByLabel("自己紹介").fill("はじめまして");
	await submit.click();

	await expect(browser).toHaveURL(/\/$/);
	await expect(browser).toHaveTitle("ホーム | Engineer-SNS");
	await expect(screen.getByRole("navigation").getByText("新規 太郎")).toBeVisible();
	await expect(screen.getByRole("navigation").getByText(`@${user.username}`)).toBeVisible();
});

test("ログアウトするとログインページに戻り、ログインが必要なページに入れなくなる", async ({
	app,
	screen,
	browser,
	createUser,
	signIn,
}) => {
	const user = await createUser();
	await signIn(user);
	await app.open("/");
	await expect(browser).toHaveTitle("ホーム | Engineer-SNS");

	await screen.getByRole("button", "ログアウト").click();
	await expect(browser).toHaveURL(/\/auth\/signin$/);

	await app.open("/search");
	await expect(browser).toHaveURL(/\/auth\/signin$/);
});
