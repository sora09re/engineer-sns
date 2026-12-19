import { crc32, deflateSync } from "node:zlib";

import type { Browser } from "@e2e-dev/web";
import type { Locator, Screen } from "e2e";

import { expect, notification, postCard, test } from "../support/test";

const solidPng = (size: number, [r, g, b]: [number, number, number]) => {
	const chunk = (type: string, data: Buffer) => {
		const body = Buffer.concat([Buffer.from(type), data]);
		const length = Buffer.alloc(4);
		length.writeUInt32BE(data.length);
		const checksum = Buffer.alloc(4);
		checksum.writeUInt32BE(crc32(body));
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

const uniqueText = (label: string) => {
	return `${label} ${crypto.randomUUID().slice(0, 8)}`;
};

const recordRequests = async (browser: Browser, url: RegExp) => {
	const sent: string[] = [];
	await browser.route({ method: "POST", url }, (route) => {
		sent.push(route.request.postData ?? "");
		return route.continue();
	});
	return sent;
};

const dispatchEnter = (
	browser: Browser,
	placeholder: string,
	modifier: "metaKey" | "ctrlKey",
	isComposing: boolean,
) => {
	return browser.evaluate(
		({ placeholder, modifier, isComposing }) => {
			const textarea = document.querySelector(`main textarea[placeholder="${placeholder}"]`);
			if (!textarea) {
				throw new Error(`textarea[placeholder="${placeholder}"] が見つかりません。`);
			}
			if (isComposing) {
				textarea.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
			}
			textarea.dispatchEvent(
				new KeyboardEvent("keydown", {
					key: "Enter",
					code: "Enter",
					bubbles: true,
					cancelable: true,
					isComposing,
					[modifier]: true,
				}),
			);
			if (isComposing) {
				textarea.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
			}
			return null;
		},
		{ placeholder, modifier, isComposing },
	);
};

interface Composer {
	placeholder: string;
	submitLabel: string;
	notice: string;
	endpoint: RegExp;
}

const checkComposer = async (screen: Screen, browser: Browser, composer: Composer) => {
	const sent = await recordRequests(browser, composer.endpoint);
	const main = screen.getByRole("main");
	const textarea = main.getByPlaceholder(composer.placeholder);
	const submit = main.getByRole("button", composer.submitLabel);

	for (const blank of ["", "   ", "\u3000\u3000", " \u3000\n "]) {
		await textarea.fill(blank);
		await expect(submit).toBeDisabled();
		await textarea.press("Meta+Enter");
		await textarea.press("Control+Enter");
		await expect(textarea).toHaveValue(blank);
	}

	const draft = uniqueText("改行");
	await textarea.fill(draft);
	await expect(submit).toBeEnabled();
	await textarea.press("Enter");
	await expect(textarea).toHaveValue(`${draft}\n`);

	const composing = uniqueText("変換中");
	await textarea.fill(composing);
	await dispatchEnter(browser, composer.placeholder, "metaKey", true);
	await dispatchEnter(browser, composer.placeholder, "ctrlKey", true);
	await expect(textarea).toHaveValue(composing);

	const confirmed = uniqueText("確定後");
	await textarea.fill(confirmed);
	await dispatchEnter(browser, composer.placeholder, "metaKey", false);
	await expect(notification(screen, composer.notice)).toBeVisible();
	await expect(textarea).toHaveValue("");
	await expect(postCard(screen, confirmed)).toBeVisible();

	const shortcuts = ["Meta+Enter", "Control+Enter"].map((shortcut) => {
		return { shortcut, content: uniqueText(shortcut) };
	});
	for (const { shortcut, content } of shortcuts) {
		await textarea.fill(content);
		await textarea.press(shortcut);
		await expect(textarea).toHaveValue("");
		await expect(postCard(screen, content)).toBeVisible();
	}

	expect(
		sent.map((body) => {
			return (JSON.parse(body) as { content: string }).content;
		}),
	).toEqual([
		confirmed,
		...shortcuts.map(({ content }) => {
			return content;
		}),
	]);
};

test("投稿フォームは空白だけでは送れず、Enter は改行、変換中でない ⌘/Ctrl+Enter だけで投稿する", async ({
	app,
	screen,
	browser,
	createUser,
	signIn,
}) => {
	await signIn(await createUser());
	await app.open("/");
	await expect(browser).toHaveTitle("ホーム | Engineer-SNS");

	await checkComposer(screen, browser, {
		placeholder: "今どうしてる？",
		submitLabel: "投稿する",
		notice: "投稿に成功しました！",
		endpoint: /\/api\/posts$/,
	});
});

test("コメントフォームは空白だけでは送れず、Enter は改行、変換中でない ⌘/Ctrl+Enter だけでコメントする", async ({
	app,
	screen,
	browser,
	createUser,
	signIn,
}) => {
	await signIn(await createUser());
	await app.open("/");
	const content = uniqueText("コメントされる投稿");
	const main = screen.getByRole("main");
	await main.getByPlaceholder("今どうしてる？").fill(content);
	await main.getByRole("button", "投稿する").click();
	await expect(notification(screen, "投稿に成功しました！")).toBeVisible();
	await postCard(screen, content).getByText(content).click();
	await expect(browser).toHaveTitle("投稿 | Engineer-SNS");

	await checkComposer(screen, browser, {
		placeholder: "コメント",
		submitLabel: "コメントする",
		notice: "コメントに成功しました！",
		endpoint: /\/api\/posts\/[^/]+\/comments$/,
	});
});

const WEBSITE_ERROR = "ウェブサイトは http:// か https:// で始まる URL を入力してください。";

const checkWebsiteRejected = async (form: Screen | Locator, submit: Locator) => {
	for (const invalid of ["example.com", "javascript:alert(1)", "ftp://example.com"]) {
		await form.getByLabel("ウェブサイト").fill(invalid);
		await expect(form.getByRole("alert")).toHaveText(WEBSITE_ERROR);
		await expect(submit).toBeDisabled();
	}
	await form.getByLabel("ウェブサイト").fill("https://example.com");
	await expect(form.getByRole("alert")).toBeHidden();
	await expect(submit).toBeEnabled();
};

const openEditProfile = async (screen: Screen) => {
	await screen.getByRole("button", "プロフィールを編集").click();
	const dialog = screen.getByRole("dialog", "プロフィールを編集");
	await expect(dialog).toBeVisible();
	return dialog;
};

test("プロフィール編集のウェブサイトは http(s) の URL だけを受け付け、保存するとリンクになる", async ({
	app,
	screen,
	browser,
	createUser,
	signIn,
}) => {
	const user = await createUser();
	await signIn(user);
	await app.open(`/profile/${user.id}`);

	const dialog = await openEditProfile(screen);
	const save = dialog.getByRole("button", "保存");
	await checkWebsiteRejected(dialog, save);
	await save.click();
	await expect(notification(screen, "更新に成功しました！")).toBeVisible();
	await expect(dialog).toBeHidden();

	const link = screen.getByRole("main").getByRole("link", "https://example.com");
	await expect(link).toHaveAttribute("href", "https://example.com");
	await browser.reload();
	await expect(link).toHaveAttribute("href", "https://example.com");
});

test("新規ユーザー登録のウェブサイトは http(s) の URL だけを受け付け、登録するとプロフィールのリンクになる", async ({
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

	await screen.getByLabel("名前").fill("リンク 太郎");
	await screen.getByLabel("ユーザーネーム").fill(user.username);
	await screen.getByLabel("メールアドレス").fill(user.email);
	const submit = screen.getByRole("button", "送信");
	await checkWebsiteRejected(screen, submit);
	await submit.click();
	await expect(browser).toHaveTitle("ホーム | Engineer-SNS");

	await app.open(`/profile/${user.id}`);
	const link = screen.getByRole("main").getByRole("link", "https://example.com");
	await expect(link).toHaveAttribute("href", "https://example.com");
	await browser.reload();
	await expect(link).toHaveAttribute("href", "https://example.com");
});

test("自己紹介・場所・ウェブサイトを空にして保存すると、消えたまま再読み込みしても戻らない", async ({
	app,
	screen,
	browser,
	createUser,
	signIn,
}) => {
	const user = await createUser();
	await signIn(user);
	await app.open(`/profile/${user.id}`);
	const main = screen.getByRole("main");
	const bio = uniqueText("消す自己紹介");
	const location = uniqueText("消す場所");

	let dialog = await openEditProfile(screen);
	await dialog.getByLabel("自己紹介").fill(bio);
	await dialog.getByLabel("場所").fill(location);
	await dialog.getByLabel("ウェブサイト").fill("https://example.com/remove");
	await dialog.getByRole("button", "保存").click();
	await expect(dialog).toBeHidden();
	await expect(main.getByText(bio)).toBeVisible();
	await expect(main.getByText(location)).toBeVisible();
	await expect(main.getByRole("link", "https://example.com/remove")).toBeVisible();

	dialog = await openEditProfile(screen);
	await dialog.getByLabel("自己紹介").fill("");
	await dialog.getByLabel("場所").fill("   ");
	await dialog.getByLabel("ウェブサイト").fill(" ");
	await dialog.getByRole("button", "保存").click();
	await expect(notification(screen, "更新に成功しました！")).toBeVisible();
	await expect(dialog).toBeHidden();

	for (let pass = 0; pass < 2; pass++) {
		await expect(main.getByText(user.name).first()).toBeVisible();
		await expect(main.getByText(bio)).toHaveCount(0);
		await expect(main.getByText(location)).toHaveCount(0);
		await expect(main.getByRole("link", "https://example.com/remove")).toHaveCount(0);
		await browser.reload();
	}
	dialog = await openEditProfile(screen);
	for (const label of ["自己紹介", "場所", "ウェブサイト"]) {
		await expect(dialog.getByLabel(label)).toHaveValue("");
	}
});

test("プロフィール画像に対応していない形式や 3MB を超える画像を選ぶと、理由が出て選んだプレビューは残る", async ({
	app,
	screen,
	browser,
	createUser,
	signIn,
}) => {
	const user = await createUser();
	await signIn(user);
	await app.open(`/profile/${user.id}`);

	const dialog = await openEditProfile(screen);
	const input = browser.locator('dialog[open] input[type="file"]');
	const preview = dialog.getByRole("img", "Profile image");
	await input.setInputFiles({
		name: "avatar.png",
		mimeType: "image/png",
		buffer: solidPng(32, [30, 144, 255]),
	});
	await expect(preview).toHaveAttribute("src", /^blob:/);
	const previewUrl = await preview.getAttribute("src");

	const invalidFiles = [
		{
			file: { name: "note.txt", mimeType: "text/plain", buffer: Buffer.from("not an image") },
			error: "対応していない画像形式です。",
		},
		{
			file: {
				name: "huge.png",
				mimeType: "image/png",
				buffer: Buffer.alloc(3 * 1024 * 1024 + 1),
			},
			error: "画像は3MBまでです。",
		},
	];
	for (const { file, error } of invalidFiles) {
		await input.setInputFiles(file);
		await expect(notification(dialog, error)).toBeVisible();
		await expect(preview).toHaveAttribute("src", previewUrl ?? "");
		await expect
			.poll(() => {
				return browser.evaluate(() => {
					return (
						document.querySelector<HTMLImageElement>('dialog[open] img[alt="Profile image"]')
							?.naturalWidth ?? null
					);
				});
			})
			.toBe(32);
	}
});

test("プロフィールを保存した直後に編集を開き直すと、保存した値から始まる", async ({
	app,
	screen,
	createUser,
	signIn,
}) => {
	const user = await createUser();
	await signIn(user);
	await app.open(`/profile/${user.id}`);
	const name = uniqueText("保存後の名前");
	const bio = uniqueText("保存後の自己紹介");

	let dialog = await openEditProfile(screen);
	await dialog.getByLabel("名前").fill(name);
	await dialog.getByLabel("自己紹介").fill(bio);
	await dialog.getByLabel("場所").fill("Sapporo");
	await dialog.getByLabel("ウェブサイト").fill("https://example.com/synced");
	await dialog.getByRole("button", "保存").click();
	await expect(notification(screen, "更新に成功しました！")).toBeVisible();
	await expect(dialog).toBeHidden();

	dialog = await openEditProfile(screen);
	await expect(dialog.getByLabel("名前")).toHaveValue(name);
	await expect(dialog.getByLabel("自己紹介")).toHaveValue(bio);
	await expect(dialog.getByLabel("場所")).toHaveValue("Sapporo");
	await expect(dialog.getByLabel("ウェブサイト")).toHaveValue("https://example.com/synced");
});
