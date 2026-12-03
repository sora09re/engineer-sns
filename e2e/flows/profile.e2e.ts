import { deflateSync } from "node:zlib";

import { expect, notification, respondNotFoundFrom, test } from "../support/test";

const solidPng = (size: number, [r, g, b]: [number, number, number]) => {
	const crcTable = Array.from({ length: 256 }, (_, n) => {
		let c = n;
		for (let k = 0; k < 8; k++) {
			c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
		}
		return c >>> 0;
	});
	const crc = (buf: Buffer) => {
		let c = 0xffffffff;
		for (const byte of buf) {
			c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
		}
		return (c ^ 0xffffffff) >>> 0;
	};
	const chunk = (type: string, data: Buffer) => {
		const body = Buffer.concat([Buffer.from(type), data]);
		const length = Buffer.alloc(4);
		length.writeUInt32BE(data.length);
		const checksum = Buffer.alloc(4);
		checksum.writeUInt32BE(crc(body));
		return Buffer.concat([length, body, checksum]);
	};
	const header = Buffer.alloc(13);
	header.writeUInt32BE(size, 0);
	header.writeUInt32BE(size, 4);
	header[8] = 8;
	header[9] = 2;
	const row = Buffer.concat([Buffer.from([0]), Buffer.from(Array(size).fill([r, g, b]).flat())]);
	return Buffer.concat([
		Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
		chunk("IHDR", header),
		chunk("IDAT", deflateSync(Buffer.concat(Array(size).fill(row)))),
		chunk("IEND", Buffer.alloc(0)),
	]);
};

test("プロフィールを編集すると、プロフィールとサイドバーに反映される", async ({
	app,
	screen,
	browser,
	createUser,
	signIn,
}) => {
	const user = await createUser();
	await signIn(user);
	await app.open(`/profile/${user.id}`);
	await expect(browser).toHaveTitle("プロフィール | Engineer-SNS");

	await screen.getByRole("button", "プロフィールを編集").click();
	const dialog = screen.getByRole("dialog", "プロフィールを編集");
	await expect(dialog).toBeVisible();
	await dialog.getByLabel("名前").fill("編集後の名前");
	await dialog.getByLabel("自己紹介").fill("編集後の自己紹介です。");
	await dialog.getByLabel("場所").fill("Fukuoka");
	await dialog.getByLabel("場所").press("Enter");

	await expect(notification(screen, "更新に成功しました！")).toBeVisible();
	await expect(dialog).toBeHidden();
	const main = screen.getByRole("main");
	await expect(main.getByText("編集後の名前").first()).toBeVisible();
	await expect(main.getByText("編集後の自己紹介です。")).toBeVisible();
	await expect(main.getByText("Fukuoka")).toBeVisible();
	await expect(screen.getByRole("navigation").getByText("編集後の名前")).toBeVisible();
});

test("名前を空にすると、理由が表示されて保存できず、入れ直すと保存できる", async ({
	app,
	screen,
	createUser,
	signIn,
}) => {
	const user = await createUser();
	await signIn(user);
	await app.open(`/profile/${user.id}`);

	await screen.getByRole("button", "プロフィールを編集").click();
	const dialog = screen.getByRole("dialog", "プロフィールを編集");
	const save = dialog.getByRole("button", "保存");
	await expect(save).toBeEnabled();

	await dialog.getByLabel("名前").fill("  ");
	await expect(dialog.getByRole("alert")).toHaveText("名前を入力してください。");
	await expect(save).toBeDisabled();

	await dialog.getByLabel("名前").fill("入れ直した名前");
	await expect(dialog.getByRole("alert")).toBeHidden();
	await expect(save).toBeEnabled();
	await save.click();
	await expect(notification(screen, "更新に成功しました！")).toBeVisible();
});

test("保存せずに閉じ、閉じ終わる前に開き直しても、入力は捨てられて今の値から始まる", async ({
	app,
	screen,
	browser,
	createUser,
	signIn,
}) => {
	const user = await createUser();
	await signIn(user);
	await app.open(`/profile/${user.id}`);

	const open = screen.getByRole("button", "プロフィールを編集");
	const dialog = screen.getByRole("dialog", "プロフィールを編集");
	await open.click();
	const name = dialog.getByLabel("名前");
	const before = await name.inputValue();
	await name.fill("保存しない名前");
	await browser.keyboard.press("Escape");
	await expect(open).toBeFocused();
	await browser.keyboard.press("Enter");

	await expect(dialog.getByLabel("名前")).toHaveValue(before);
});

test("プロフィール画像をアップロードできる", async ({
	app,
	screen,
	browser,
	createUser,
	signIn,
}) => {
	const user = await createUser();
	await signIn(user);
	await app.open(`/profile/${user.id}`);

	await screen.getByRole("button", "プロフィールを編集").click();
	const dialog = screen.getByRole("dialog", "プロフィールを編集");
	await browser.locator('[role="dialog"] input[type="file"]').setInputFiles({
		name: "avatar.png",
		mimeType: "image/png",
		buffer: solidPng(32, [255, 99, 71]),
	});
	await expect(dialog.getByRole("img", "Profile image")).toHaveAttribute("src", /^blob:/);
	await dialog.getByRole("button", "保存").click();
	await expect(notification(screen, "更新に成功しました！")).toBeVisible();

	const avatar = screen.getByRole("main").getByRole("img", "プロフィール画像");
	await expect(avatar).toHaveAttribute(
		"src",
		new RegExp(`/storage/v1/object/public/profile_image/${user.id}/[0-9a-f-]{36}\\.png$`),
	);
	await expect
		.poll(() => {
			return browser.evaluate(() => {
				return (
					document.querySelector<HTMLImageElement>('main img[alt="プロフィール画像"]')
						?.naturalWidth ?? null
				);
			});
		})
		.toBe(32);
});

test("存在しないユーザーのプロフィールは 404 を表示する", async ({
	app,
	screen,
	browser,
	createUser,
	signIn,
}) => {
	await signIn(await createUser());
	await app.open("/profile/00000000-0000-0000-0000-000000000000");

	await expect(screen.getByText("ページが見つかりません。")).toBeVisible();
	await screen.getByRole("link", "ホームへ戻る").click();
	await expect(browser).toHaveTitle("ホーム | Engineer-SNS");
});

test("開いたあとにプロフィールを取り直して 404 になると、見つからないと表示する", async ({
	app,
	screen,
	browser,
	createUser,
	signIn,
}) => {
	const other = await createUser();
	await signIn(await createUser());
	await app.open(`/profile/${other.id}`);
	await expect(browser).toHaveTitle("プロフィール | Engineer-SNS");

	await respondNotFoundFrom(browser, `/api/users/${other.id}`);
	await screen.getByRole("button", "フォロー").click();

	await expect(screen.getByText("ページが見つかりません。")).toBeVisible();
});
