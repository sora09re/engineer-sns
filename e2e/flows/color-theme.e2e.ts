import type { Screen } from "@e2e-dev/core";
import type { Browser } from "@e2e-dev/web";

import { expect, test } from "../support/test";

type Choice = "システム" | "ライト" | "ダーク";

const openAccountMenu = async (screen: Screen) => {
	await screen.getByRole("navigation").getByRole("button", "アカウントメニュー").click();
	await expect(screen.getByText("テーマ")).toBeVisible();
};

const choose = async (browser: Browser, choice: Choice) => {
	await browser.locator(`label[title="${choice}"]`).click();
};

const expectApplied = async (browser: Browser, scheme: "light" | "dark") => {
	await expect(browser.locator("html")).toHaveAttribute("data-color-scheme", scheme);
};

const expectChecked = async (screen: Screen, choice: Choice) => {
	for (const option of ["システム", "ライト", "ダーク"] as const) {
		const radio = screen.getByRole("radio", option);
		if (option === choice) {
			await expect(radio).toBeChecked();
		} else {
			await expect(radio).not.toBeChecked();
		}
	}
};

test.beforeEach(async ({ app, screen, browser, createUser, signIn }) => {
	await browser.emulateMedia({ colorScheme: "light" });
	await signIn(await createUser());
	await app.open("/");
	await expect(
		screen.getByRole("navigation").getByRole("button", "アカウントメニュー"),
	).toBeVisible();
});

test("アカウントメニューでテーマを切り替えると、画面のテーマと選択中の選択肢が変わる", async ({
	screen,
	browser,
}) => {
	await openAccountMenu(screen);
	await expectChecked(screen, "システム");
	await expectApplied(browser, "light");

	await choose(browser, "ダーク");
	await expectApplied(browser, "dark");
	await expectChecked(screen, "ダーク");

	await choose(browser, "ライト");
	await expectApplied(browser, "light");
	await expectChecked(screen, "ライト");

	await choose(browser, "ダーク");
	await choose(browser, "システム");
	await expectApplied(browser, "light");
	await expectChecked(screen, "システム");
});

for (const [choice, scheme] of [
	["ダーク", "dark"],
	["ライト", "light"],
] as const) {
	test(`「${choice}」を選ぶと、再読み込みしても OS の設定によらずテーマが残る`, async ({
		screen,
		browser,
	}) => {
		const opposite = scheme === "dark" ? "light" : "dark";
		await browser.emulateMedia({ colorScheme: opposite });
		await openAccountMenu(screen);
		await choose(browser, choice);
		await expectApplied(browser, scheme);

		await browser.reload();

		await expectApplied(browser, scheme);
		await openAccountMenu(screen);
		await expectChecked(screen, choice);
	});
}

test("「システム」を選ぶと OS の設定に従い、表示中に OS の設定が変わってもその場で追従する", async ({
	screen,
	browser,
}) => {
	await openAccountMenu(screen);
	await choose(browser, "ダーク");
	await choose(browser, "システム");
	await expectApplied(browser, "light");

	await browser.emulateMedia({ colorScheme: "dark" });
	await expectApplied(browser, "dark");
	await expectChecked(screen, "システム");

	await browser.emulateMedia({ colorScheme: "light" });
	await expectApplied(browser, "light");

	await browser.emulateMedia({ colorScheme: "dark" });
	await browser.reload();
	await expectApplied(browser, "dark");
	await openAccountMenu(screen);
	await expectChecked(screen, "システム");
});
