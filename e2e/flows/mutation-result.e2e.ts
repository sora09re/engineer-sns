import { expect, notification, postCard, test } from "../support/test";

test("プロフィールの編集で使われているユーザーネームにすると、API の理由が表示されて閉じない", async ({
	app,
	screen,
	createUser,
	signIn,
}) => {
	const other = await createUser();
	const user = await createUser();
	await signIn(user);
	await app.open(`/profile/${user.id}`);

	await screen.getByRole("button", "プロフィールを編集").click();
	const dialog = screen.getByRole("dialog", "プロフィールを編集");
	await dialog.getByLabel("ユーザーネーム").fill(other.username);
	await dialog.getByRole("button", "保存").click();

	await expect(notification(screen, "このユーザーネームはすでに使われています。")).toBeVisible();
	await expect(dialog).toBeVisible();
});

test("新規ユーザー登録で使われているユーザーネームにすると、API の理由が表示されて登録のページに残る", async ({
	app,
	screen,
	browser,
	createUser,
	signIn,
}) => {
	const other = await createUser();
	const user = await createUser({ withProfile: false });
	await signIn(user);
	await app.open("/auth/new-user");

	await screen.getByLabel("名前").fill("新規 太郎");
	await screen.getByLabel("ユーザーネーム").fill(other.username);
	await screen.getByLabel("メールアドレス").fill(user.email);
	await screen.getByRole("button", "送信").click();

	await expect(notification(screen, "このユーザーネームはすでに使われています。")).toBeVisible();
	await expect(browser).toHaveURL(/\/auth\/new-user$/);
});

test("投稿のモーダルを閉じて開き直したあとに前の投稿が済んでも、開き直したモーダルは閉じない", async ({
	app,
	screen,
	browser,
	createUser,
	signIn,
}) => {
	await signIn(await createUser());
	await app.open("/");
	let release!: () => void;
	const released = new Promise<void>((resolve) => {
		release = resolve;
	});
	await browser.route({ method: "POST", url: "**/api/posts" }, async (route) => {
		await released;
		await route.fallback();
	});

	const open = screen.getByRole("navigation").getByRole("button", "投稿する");
	const dialog = screen.getByRole("dialog");
	await open.click();
	const content = `閉じる前の投稿 ${crypto.randomUUID().slice(0, 8)}`;
	await dialog.getByPlaceholder("今どうしてる？").fill(content);
	await dialog.getByRole("button", "投稿する").click();
	await expect(notification(screen, "投稿中...")).toBeVisible();
	await browser.keyboard.press("Escape");
	await expect(dialog).toBeHidden();

	await open.click();
	await expect(dialog).toBeVisible();
	const draft = `開き直したあとの下書き ${crypto.randomUUID().slice(0, 8)}`;
	const textbox = dialog.getByPlaceholder("今どうしてる？");
	await textbox.fill(draft);
	release();

	await expect(notification(screen, "投稿に成功しました！")).toBeVisible();
	await expect(postCard(screen, content)).toBeVisible();
	await expect(dialog).toBeVisible();
	await expect(textbox).toHaveValue(draft);
});
