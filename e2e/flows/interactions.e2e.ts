import type { Browser } from "@e2e-dev/web";

import { expect, notification, postCard, test } from "../support/test";

const uniqueText = (label: string) => {
	return `${label} ${crypto.randomUUID().slice(0, 8)}`;
};

const BACKDROP_POINT = { x: 10, y: 10 } as const;

const clickBackdrop = async (browser: Browser) => {
	await browser.mouse.move(BACKDROP_POINT.x, BACKDROP_POINT.y);
	await browser.mouse.down();
	await browser.mouse.up();
};

test("削除の送信中はボタンが無効になり、Escape や閉じるボタンや背景クリックでもモーダルが閉じない", async ({
	app,
	screen,
	browser,
	services,
	createUser,
	signIn,
}) => {
	const me = await createUser();
	const postId = crypto.randomUUID();
	const content = uniqueText("削除ロックの投稿");
	await services.supabase.insertRows("posts", [{ id: postId, user_id: me.id, content }]);
	await signIn(me);

	const deleteGate = Promise.withResolvers<void>();
	let deleteRequests = 0;
	await browser.route(
		{ method: "DELETE", url: new RegExp(`/api/posts/${postId}(\\?.*)?$`) },
		async (route) => {
			deleteRequests += 1;
			await deleteGate.promise;
			await route.fallback();
		},
	);

	await app.open("/");
	const card = postCard(screen, content);
	await expect(card).toBeVisible();

	await card.getByRole("button", "投稿メニュー").click();
	await screen.getByRole("menuitem", "削除").click();

	const dialog = screen.getByRole("dialog", "投稿を削除しますか？");
	await expect(dialog).toBeVisible();
	const confirmButton = dialog.getByRole("button").filter({ hasText: "削除する" });
	const cancelButton = dialog.getByRole("button", "キャンセル");
	try {
		await confirmButton.click();

		await expect.poll(() => deleteRequests).toBe(1);
		await expect(cancelButton).toBeDisabled();
		await expect(confirmButton).toBeDisabled();

		await browser.keyboard.press("Escape");
		await expect(dialog).toBeVisible();

		await dialog.getByRole("button", "閉じる").click();
		await expect(dialog).toBeVisible();

		await clickBackdrop(browser);
		await expect(dialog).toBeVisible();
		expect(deleteRequests).toBe(1);
	} finally {
		deleteGate.resolve();
	}

	await expect(dialog).toBeHidden();
	await expect(notification(screen, "削除しました。")).toBeVisible();
	await expect(card).toHaveCount(0);
	expect(deleteRequests).toBe(1);
});

test("プロフィール編集の送信中は Escape や閉じるボタンや背景クリックでもモーダルが閉じない", async ({
	app,
	screen,
	browser,
	createUser,
	signIn,
}) => {
	const me = await createUser();
	await signIn(me);

	const updateGate = Promise.withResolvers<void>();
	let updateRequests = 0;
	await browser.route({ method: "PUT", url: /\/api\/me(\?.*)?$/ }, async (route) => {
		updateRequests += 1;
		await updateGate.promise;
		await route.fallback();
	});

	await app.open(`/profile/${me.id}`);
	await screen.getByRole("button", "プロフィールを編集").click();

	const dialog = screen.getByRole("dialog", "プロフィールを編集");
	await expect(dialog).toBeVisible();
	const updatedName = uniqueText("送信中ロックの名前");
	const saveButton = dialog.getByRole("button").filter({ hasText: "保存" });
	await dialog.getByLabel("名前").fill(updatedName);
	try {
		await saveButton.click();

		await expect.poll(() => updateRequests).toBe(1);
		await expect(saveButton).toBeDisabled();

		await browser.keyboard.press("Escape");
		await expect(dialog).toBeVisible();

		await dialog.getByRole("button", "閉じる").click();
		await expect(dialog).toBeVisible();

		await clickBackdrop(browser);
		await expect(dialog).toBeVisible();
		expect(updateRequests).toBe(1);
	} finally {
		updateGate.resolve();
	}

	await expect(notification(screen, "更新に成功しました！")).toBeVisible();
	await expect(dialog).toBeHidden();
	await expect(screen.getByRole("main").getByText(updatedName).first()).toBeVisible();
});

test("モーダルの中から背景へドラッグしても閉じず、背景を直接クリックすると閉じる", async ({
	app,
	screen,
	browser,
	createUser,
	signIn,
}) => {
	await signIn(await createUser());
	await app.open("/");

	await screen.getByRole("navigation").getByRole("button", "投稿する").click();
	const dialog = screen.getByRole("dialog", "新規投稿");
	await expect(dialog).toBeVisible();

	const textarea = dialog.getByPlaceholder("今どうしてる？");
	const textareaBox = await textarea.boundingBox();
	if (!textareaBox) {
		throw new Error("投稿モーダルのテキストエリアの座標を取得できませんでした。");
	}
	const inX = textareaBox.x + textareaBox.width / 2;
	const inY = textareaBox.y + textareaBox.height / 2;

	await browser.mouse.move(inX, inY);
	await browser.mouse.down();
	await browser.mouse.move(BACKDROP_POINT.x, BACKDROP_POINT.y);
	await browser.mouse.up();

	await expect(dialog).toBeVisible();

	await clickBackdrop(browser);

	await expect(dialog).toBeHidden();
});

test("投稿メニューは ArrowDown / ArrowUp / Escape / Enter で操作でき、Escape でトリガーにフォーカスが戻る", async ({
	app,
	screen,
	browser,
	services,
	createUser,
	signIn,
}) => {
	const me = await createUser();
	const content = uniqueText("メニュー操作の投稿");
	await services.supabase.insertRows("posts", [{ user_id: me.id, content }]);
	await signIn(me);

	await app.open("/");
	const card = postCard(screen, content);
	const trigger = card.getByRole("button", "投稿メニュー");
	await expect(trigger).toBeVisible();
	await expect(trigger).toHaveAttribute("aria-expanded", "false");

	await trigger.focus();
	await expect(trigger).toBeFocused();

	await browser.keyboard.press("ArrowDown");
	const menu = screen.getByRole("menu", "投稿メニュー");
	const deleteItem = menu.getByRole("menuitem", "削除");
	await expect(menu).toBeVisible();
	await expect(trigger).toHaveAttribute("aria-expanded", "true");
	await expect(deleteItem).toBeFocused();

	await browser.keyboard.press("Escape");
	await expect(screen.getByRole("menu")).toHaveCount(0);
	await expect(trigger).toHaveAttribute("aria-expanded", "false");
	await expect(trigger).toBeFocused();

	await browser.keyboard.press("ArrowUp");
	await expect(menu).toBeVisible();
	await expect(trigger).toHaveAttribute("aria-expanded", "true");
	await expect(deleteItem).toBeFocused();

	await browser.keyboard.press("Enter");
	await expect(screen.getByRole("dialog", "投稿を削除しますか？")).toBeVisible();
	await expect(browser).toHaveURL(/\/$/);
});

test("アカウントメニューは外側のクリックで閉じ、Escape では閉じてトリガーにフォーカスが戻る", async ({
	app,
	screen,
	browser,
	createUser,
	signIn,
}) => {
	await signIn(await createUser());
	await app.open("/");

	const trigger = screen.getByRole("navigation").getByRole("button", "アカウントメニュー");
	await expect(trigger).toBeVisible();

	await trigger.click();
	await expect(trigger).toHaveAttribute("aria-expanded", "true");
	await expect(screen.getByText("テーマ")).toBeVisible();

	await screen.getByRole("main").click({ position: { x: 10, y: 10 } });
	await expect(screen.getByText("テーマ")).toBeHidden();
	await expect(trigger).toHaveAttribute("aria-expanded", "false");

	await trigger.click();
	await expect(trigger).toHaveAttribute("aria-expanded", "true");
	await expect(screen.getByText("テーマ")).toBeVisible();

	const lightRadio = screen.getByRole("radio", "ライト");
	await lightRadio.focus();
	await expect(lightRadio).toBeFocused();

	await browser.keyboard.press("Escape");
	await expect(screen.getByText("テーマ")).toBeHidden();
	await expect(trigger).toHaveAttribute("aria-expanded", "false");
	await expect(trigger).toBeFocused();
});

test("フォロー一覧のタブは ArrowRight / ArrowLeft で循環し、フォーカス・ARIA・URL・一覧が連動する", async ({
	app,
	screen,
	browser,
	services,
	createUser,
	signIn,
}) => {
	const me = await createUser();
	const follower = await createUser();
	const followee = await createUser();
	await services.supabase.insertRows("follows", [
		{ follower_id: follower.id, followee_id: me.id },
		{ follower_id: me.id, followee_id: followee.id },
	]);
	await signIn(me);

	await app.open(`/profile/${me.id}/follows?tab=followers`);
	const followersTab = screen.getByRole("tab", "フォロワー");
	const followeesTab = screen.getByRole("tab", "フォロー中");
	const panel = screen.getByRole("tabpanel");

	const expectActiveTab = async (tab: "followers" | "followees") => {
		const activeTab = tab === "followers" ? followersTab : followeesTab;
		const inactiveTab = tab === "followers" ? followeesTab : followersTab;
		const shownUsername = tab === "followers" ? follower.username : followee.username;
		const hiddenUsername = tab === "followers" ? followee.username : follower.username;

		await expect(browser).toHaveURL(new RegExp(`/profile/${me.id}/follows\\?tab=${tab}$`));
		await expect(activeTab).toHaveAttribute("aria-selected", "true");
		await expect(inactiveTab).toHaveAttribute("aria-selected", "false");
		await expect(inactiveTab).not.toHaveAttribute("aria-controls");
		const panelId = await panel.getAttribute("id");
		if (!panelId) {
			throw new Error("タブパネルに id 属性がありません。");
		}
		await expect(activeTab).toHaveAttribute("aria-controls", panelId);
		await expect(panel.getByText(`@${shownUsername}`)).toBeVisible();
		await expect(panel.getByText(`@${hiddenUsername}`)).toHaveCount(0);
	};

	await expectActiveTab("followers");

	await followersTab.focus();
	await expect(followersTab).toBeFocused();

	await browser.keyboard.press("ArrowRight");
	await expect(followeesTab).toBeFocused();
	await expectActiveTab("followees");

	await browser.keyboard.press("ArrowRight");
	await expect(followersTab).toBeFocused();
	await expectActiveTab("followers");

	await browser.keyboard.press("ArrowLeft");
	await expect(followeesTab).toBeFocused();
	await expectActiveTab("followees");
});
