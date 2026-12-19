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
	await expect(submit).toBeDisabled();
	await expect(screen.getByRole("alert")).toBeHidden();

	await screen.getByLabel("名前").click();
	await screen.getByLabel("ユーザーネーム").click();
	await expect(screen.getByRole("alert")).toHaveText("名前を入力してください。");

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

test("ユーザーのあるアカウントがログインや新規ユーザー登録のページを開くと、ホームに送られる", async ({
	app,
	browser,
	createUser,
	signIn,
}) => {
	const user = await createUser();
	await signIn(user);

	for (const path of ["/auth/signin", "/auth/new-user", "/auth/callback"]) {
		await app.open(path);
		await expect(browser).toHaveURL(/\/$/);
		await expect(browser).toHaveTitle("ホーム | Engineer-SNS");
	}
});

test("ユーザーのないアカウントがログインページを開くと、新規ユーザー登録に送られる", async ({
	app,
	browser,
	createUser,
	signIn,
}) => {
	const user = await createUser({ withProfile: false });
	await signIn(user);

	await app.open("/auth/signin");
	await expect(browser).toHaveURL(/\/auth\/new-user$/);
});

test("未ログインで認証コールバックを開くとエラー表示になり、ログインページへ戻れる", async ({
	app,
	screen,
	browser,
}) => {
	await app.open("/auth/callback?error_description=Access%20denied");

	await expect(screen.getByText("ログインに失敗しました。")).toBeVisible();
	await expect(screen.getByText("Access denied")).toBeVisible();
	await screen.getByRole("link", "ログインページへ戻る").click();

	await expect(browser).toHaveURL(/\/auth\/signin$/);
	await expect(screen.getByRole("button", "Githubでログイン")).toBeVisible();

	await app.open("/auth/callback");

	await expect(screen.getByText("ログインに失敗しました。")).toBeVisible();
	await expect(screen.getByRole("link", "ログインページへ戻る")).toBeVisible();
});
