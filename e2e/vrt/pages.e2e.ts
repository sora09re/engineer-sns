import { expect, postCard, test as base } from "../support/test";
import { ALICE, BOB, POSTS, VRT_KEYWORD } from "../support/vrt-fixtures";

const VIEWPORT = { width: 1280, height: 800 };

const test = base.extend<{ capture: (name: string) => Promise<void> }>({
	capture: async ({ screen, browser }, use) => {
		await use(async (name) => {
			await browser.mouse.move(0, 0);
			const height = await browser.evaluate(() => {
				return document.documentElement.scrollHeight;
			});
			if (height > VIEWPORT.height) {
				await browser.setViewport({ ...VIEWPORT, height });
			}
			await expect(screen).toHaveScreenshot(`${name}.png`, { maxDiffPixelRatio: 0.001 });
		});
	},
});

test.describe("未ログイン", () => {
	test("ログイン", async ({ app, screen, capture }) => {
		await app.open("/auth/signin");
		await expect(screen.getByRole("button", "Githubでログイン")).toBeVisible();
		await capture("signin");
	});

	test("新規ユーザー登録", async ({ app, screen, capture, services, signIn }) => {
		await signIn(services.supabase.vrt.newbie);
		await app.open("/auth/new-user");
		await expect(screen.getByLabel("名前")).toBeVisible();
		await capture("new-user");
	});
});

test.describe("ログイン済み（Alice）", () => {
	test.beforeEach(async ({ services, signIn }) => {
		await signIn(services.supabase.vrt.alice);
	});

	test("ホーム", async ({ app, screen, capture }) => {
		await app.open("/");
		await expect(postCard(screen, "TypeScript のコードです。")).toBeVisible();
		await capture("home");
	});

	test("投稿の詳細", async ({ app, screen, capture }) => {
		await app.open(`/posts/${POSTS.bobFirst}`);
		await expect(postCard(screen, "よろしくお願いします！")).toBeVisible();
		await capture("post-detail");
	});

	test("自分のプロフィール", async ({ app, screen, capture }) => {
		await app.open(`/profile/${ALICE.id}`);
		await expect(screen.getByRole("button", "プロフィールを編集")).toBeVisible();
		await capture("profile-self");
	});

	test("ほかの人のプロフィール", async ({ app, screen, capture }) => {
		await app.open(`/profile/${BOB.id}`);
		await expect(screen.getByRole("button", "フォロー中")).toBeVisible();
		await capture("profile-other");
	});

	test("フォロー一覧", async ({ app, screen, capture }) => {
		await app.open(`/profile/${ALICE.id}/follows`);
		await expect(screen.getByRole("tabpanel").getByText(`@${BOB.username}`)).toBeVisible();
		await capture("follows");
	});

	test("検索（投稿）", async ({ app, screen, capture }) => {
		await app.open("/search");
		await screen.getByPlaceholder("キーワード検索").fill(VRT_KEYWORD);
		await expect(postCard(screen, "Alice の投稿です。")).toBeVisible();
		await capture("search-posts");
	});

	test("検索（ユーザー）", async ({ app, screen, capture }) => {
		await app.open("/search");
		await screen.getByPlaceholder("キーワード検索").fill("VRT 用の");
		await screen.getByRole("tab", "ユーザー").click();
		await expect(screen.getByRole("tabpanel").getByText(`@${BOB.username}`)).toBeVisible();
		await capture("search-users");
	});

	test("投稿のモーダル", async ({ app, screen, capture }) => {
		await app.open("/");
		await screen.getByRole("navigation").getByRole("button", "投稿する").click();
		await expect(screen.getByRole("dialog")).toBeVisible();
		await capture("modal-post");
	});

	test("プロフィール編集のモーダル", async ({ app, screen, capture }) => {
		await app.open(`/profile/${ALICE.id}`);
		await screen.getByRole("button", "プロフィールを編集").click();
		await expect(screen.getByRole("dialog", "プロフィールを編集")).toBeVisible();
		await capture("modal-edit-profile");
	});

	test("投稿のメニュー", async ({ app, screen, capture }) => {
		await app.open(`/profile/${ALICE.id}`);
		await postCard(screen, "Alice の投稿です。").getByRole("button", "投稿メニュー").click();
		await expect(screen.getByRole("menuitem", "削除")).toBeVisible();
		await capture("menu-post");
	});

	test("アカウントメニュー", async ({ app, screen, capture }) => {
		await app.open("/");
		await screen.getByRole("button", "アカウントメニュー").click();
		await expect(screen.getByRole("radio", "システム")).toBeChecked();
		await expect(screen.getByText("テーマ")).toBeVisible();
		await capture("menu-account");
	});

	test("404", async ({ app, screen, capture }) => {
		await app.open("/posts/00000000-0000-0000-0000-000000000000");
		await expect(screen.getByText("ページが見つかりません。")).toBeVisible();
		await capture("not-found");
	});
});

test.describe("ダークモード（Alice）", () => {
	test.beforeEach(async ({ browser, services, signIn }) => {
		await browser.emulateMedia({ colorScheme: "dark" });
		await signIn(services.supabase.vrt.alice);
	});

	test("ホーム", async ({ app, screen, browser, capture }) => {
		await app.open("/");
		await expect(postCard(screen, "TypeScript のコードです。")).toBeVisible();
		await expect(browser.locator("html")).toHaveAttribute("data-color-scheme", "dark");
		await capture("dark-home");
	});

	test("投稿のモーダル", async ({ app, screen, capture }) => {
		await app.open("/");
		await screen.getByRole("navigation").getByRole("button", "投稿する").click();
		await expect(screen.getByRole("dialog")).toBeVisible();
		await capture("dark-modal-post");
	});

	test("アカウントメニュー", async ({ app, screen, capture }) => {
		await app.open("/");
		await screen.getByRole("button", "アカウントメニュー").click();
		await expect(screen.getByRole("radio", "システム")).toBeChecked();
		await expect(screen.getByText("テーマ")).toBeVisible();
		await capture("dark-menu-account");
	});
});
