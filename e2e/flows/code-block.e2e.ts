import type { Browser } from "@e2e-dev/web";

import { expect, postCard, test } from "../support/test";

const uniqueText = (label: string) => {
	return `${label} ${crypto.randomUUID().slice(0, 8)}`;
};

const codeIn = (label: string) => {
	return `article:has-text(${JSON.stringify(label)}) pre`;
};

const codeText = (browser: Browser, label: string) => {
	return browser.evaluate((text) => {
		const article = [...document.querySelectorAll("article")].find((element) => {
			return element.textContent?.includes(text);
		});
		return article?.querySelector("pre code")?.textContent ?? null;
	}, label);
};

const indented = "  if (x) {\n    y();\n  }";

test("言語の指定がない、知らない言語、エイリアス、前後に空行があるコードブロックを落ちずに表示する", async ({
	app,
	screen,
	browser,
	services,
	createUser,
	signIn,
}) => {
	const me = await createUser();
	const plain = uniqueText("言語なし");
	const unknown = uniqueText("知らない言語");
	const alias = uniqueText("エイリアス");
	const padded = uniqueText("前後に空行");
	await services.supabase.insertRows("posts", [
		{ user_id: me.id, content: `${plain}\n\`\`\`\n<div>{{ name }}</div>\n\`\`\`` },
		{ user_id: me.id, content: `${unknown}\n\`\`\`unknownlang\necho hello\n\`\`\`` },
		{ user_id: me.id, content: `${alias}\n\`\`\`js\nconst x = 1;\n\`\`\`` },
		{ user_id: me.id, content: `${padded}\n\`\`\`js\n\n\n${indented}\n\n\n\`\`\`` },
	]);
	await signIn(me);

	await app.open(`/profile/${me.id}`);
	await expect(browser).toHaveTitle("プロフィール | Engineer-SNS");

	await expect(postCard(screen, plain)).toBeVisible();
	await expect(browser.locator(codeIn(plain))).toBeVisible();
	expect(await codeText(browser, plain)).toBe("<div>{{ name }}</div>");

	await expect(browser.locator(codeIn(unknown))).toBeVisible();
	expect(await codeText(browser, unknown)).toBe("echo hello");

	await expect(browser.locator(codeIn(alias))).toContainText("const x = 1;");
	expect(await codeText(browser, alias)).toBe("const x = 1;");
	expect(await browser.locator(`${codeIn(alias)} span`).count()).toBeGreaterThan(1);

	await expect(browser.locator(codeIn(padded))).toBeVisible();
	expect(await codeText(browser, padded)).toBe(indented);
});

test("コードブロックのコピーは、前後の空行を除き先頭のインデントを保って書き込み、しばらく Copied と出して Copy に戻る。押しても詳細には行かない", async ({
	app,
	screen,
	browser,
	services,
	createUser,
	signIn,
}) => {
	const me = await createUser();
	const label = uniqueText("コピーする");
	await services.supabase.insertRows("posts", [
		{ user_id: me.id, content: `${label}\n\`\`\`js\n\n\n${indented}\n\n\n\`\`\`` },
	]);
	await signIn(me);
	await browser.addInitScript(() => {
		navigator.clipboard.writeText = async (text) => {
			document.documentElement.dataset.copied = text;
		};
	});

	await app.open(`/profile/${me.id}`);
	await expect(browser).toHaveTitle("プロフィール | Engineer-SNS");
	const card = postCard(screen, label);
	const tooltip = browser.locator(
		`article:has-text(${JSON.stringify(label)}) div:has(> pre) [role="tooltip"]`,
	);
	await expect(card.getByRole("button", "Copy")).toBeVisible();
	await expect(tooltip).toHaveText("Copy");

	await browser.locator(codeIn(label)).click();
	await expect(browser).toHaveURL(new RegExp(`/profile/${me.id}$`));

	const clickedAt = Date.now();
	await card.getByRole("button", "Copy").click();

	await expect(card.getByRole("button", "Copied")).toBeVisible();
	await expect(tooltip).toHaveText("Copied");
	expect(
		await browser.evaluate(() => {
			return document.documentElement.dataset.copied ?? null;
		}),
	).toBe(indented);
	await expect(browser).toHaveURL(new RegExp(`/profile/${me.id}$`));

	await expect(card.getByRole("button", "Copy")).toBeVisible();
	expect(Date.now() - clickedAt).toBeGreaterThanOrEqual(1500);
	await expect(tooltip).toHaveText("Copy");
	await expect(card.getByRole("button", "Copied")).toHaveCount(0);
	await expect(browser).toHaveURL(new RegExp(`/profile/${me.id}$`));
	await expect(browser).toHaveTitle("プロフィール | Engineer-SNS");
});
