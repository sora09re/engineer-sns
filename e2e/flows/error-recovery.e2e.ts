import type { Screen } from "e2e";

import { expect, notification, postCard, test } from "../support/test";

const uniqueText = (label: string) => {
	return `${label} ${crypto.randomUUID().slice(0, 8)}`;
};

const postFromHome = async (screen: Screen, label: string) => {
	const content = uniqueText(label);
	const form = screen.getByRole("main");
	await form.getByPlaceholder("今どうしてる？").fill(content);
	await form.getByRole("button", "投稿する").click();
	await expect(postCard(screen, content)).toBeVisible();
	return content;
};

test("投稿の詳細の取得が message 付きの 500 なら、その理由を出し、再読み込みで戻る", async ({
	app,
	screen,
	browser,
	services,
	createUser,
	signIn,
}) => {
	const me = await createUser();
	const content = uniqueText("詳細の 500");
	const postId = crypto.randomUUID();
	await services.supabase.insertRows("posts", [{ id: postId, user_id: me.id, content }]);
	await signIn(me);
	const detail = { method: "GET", url: new RegExp(`/api/posts/${postId}(\\?.*)?$`) };
	await browser.route(detail, (route) => {
		return route.fulfill({ status: 500, json: { message: "サーバーが混み合っています。" } });
	});

	await app.open(`/posts/${postId}`);

	await expect(screen.getByText("エラーが発生しました。")).toBeVisible();
	await expect(screen.getByText("サーバーが混み合っています。")).toBeVisible();
	await expect(screen.getByText("ページが見つかりません。")).toHaveCount(0);

	await browser.unroute(detail);
	await screen.getByRole("button", "再読み込み").click();

	await expect(postCard(screen, content)).toBeVisible();
	await expect(screen.getByText("エラーが発生しました。")).toHaveCount(0);
});

test("タイムラインの取得が message なしの 500 なら、生の内容を出さずに汎用の文言を出す", async ({
	app,
	screen,
	browser,
	createUser,
	signIn,
}) => {
	await signIn(await createUser());
	await browser.route({ method: "GET", url: /\/api\/posts\/timeline(\?.*)?$/ }, (route) => {
		return route.fulfill({ status: 500, body: "Internal Server Error", contentType: "text/plain" });
	});

	await app.open("/");

	await expect(screen.getByText("エラーが発生しました。")).toBeVisible();
	await expect(screen.getByText("時間をおいて再度お試しください。")).toBeVisible();
	await expect(screen.getByText("Internal Server Error")).toHaveCount(0);
	await expect(screen.getByText("ページが見つかりません。")).toHaveCount(0);
});

test("いいねが失敗すると、楽観的に付いたいいねが戻り、理由が表示される", async ({
	app,
	screen,
	browser,
	createUser,
	signIn,
}) => {
	await signIn(await createUser());
	await app.open("/");
	const content = await postFromHome(screen, "いいねの失敗");
	const card = postCard(screen, content);
	let release!: () => void;
	const released = new Promise<void>((resolve) => {
		release = resolve;
	});
	await browser.route({ method: "PUT", url: /\/api\/posts\/[^/]+\/like$/ }, async (route) => {
		await released;
		await route.fulfill({ status: 500, json: { message: "いいねできませんでした。" } });
	});

	await card.getByRole("button", "いいね").click();

	const liked = card.getByRole("button", "いいねを取り消す");
	await expect(liked).toHaveText("1");
	await expect(liked).toHaveAttribute("aria-pressed", "true");

	release();

	const unliked = card.getByRole("button", "いいね");
	await expect(notification(screen, "いいねできませんでした。")).toBeVisible();
	await expect(unliked).toHaveText("0");
	await expect(unliked).toHaveAttribute("aria-pressed", "false");
});

test("投稿が 500 で失敗すると、通知が出て下書きが残り、そのまま送り直せる", async ({
	app,
	screen,
	browser,
	createUser,
	signIn,
}) => {
	await signIn(await createUser());
	await app.open("/");
	const create = { method: "POST", url: "**/api/posts" };
	await browser.route(create, (route) => {
		return route.fulfill({ status: 500, json: { message: "投稿を保存できませんでした。" } });
	});
	const form = screen.getByRole("main");
	const textbox = form.getByPlaceholder("今どうしてる？");
	const submit = form.getByRole("button", "投稿する");
	const content = uniqueText("送り直す投稿");

	await textbox.fill(content);
	await submit.click();

	await expect(notification(screen, "投稿を保存できませんでした。")).toBeVisible();
	await expect(textbox).toHaveValue(content);
	await expect(submit).toBeEnabled();

	await browser.unroute(create);
	await submit.click();

	await expect(notification(screen, "投稿に成功しました！")).toBeVisible();
	await expect(postCard(screen, content)).toBeVisible();
	await expect(textbox).toHaveValue("");
});

test("削除が 403 で断られると、API の理由が表示されて投稿が残る", async ({
	app,
	screen,
	browser,
	createUser,
	signIn,
}) => {
	await signIn(await createUser());
	await app.open("/");
	const content = await postFromHome(screen, "削除できない投稿");
	await browser.route({ method: "DELETE", url: /\/api\/posts\/[^/?]+$/ }, (route) => {
		return route.fulfill({ status: 403, json: { message: "削除する権限がありません。" } });
	});
	const card = postCard(screen, content);

	await card.getByRole("button", "投稿メニュー").click();
	await screen.getByRole("menuitem", "削除").click();
	await screen.getByRole("dialog").getByRole("button", "削除する").click();

	await expect(notification(screen, "削除する権限がありません。")).toBeVisible();
	await expect(card).toBeVisible();
});

test("検索の取得が 500 で失敗すると、データの取得に失敗したと通知する", async ({
	app,
	screen,
	browser,
	createUser,
	signIn,
}) => {
	await signIn(await createUser());
	await browser.route({ method: "GET", url: /\/api\/(posts|users)\/search(\?.*)?$/ }, (route) => {
		return route.fulfill({ status: 500, json: { message: "検索できませんでした。" } });
	});

	await app.open(`/search?q=${encodeURIComponent(uniqueText("失敗する検索"))}`);

	await expect(notification(screen, "データの取得に失敗しました。")).toBeVisible();
});

test("タイムラインの次のページの取得が失敗すると「続きを読み込む」が出て、押すと 21 件目が出る", async ({
	app,
	screen,
	browser,
	services,
	createUser,
	signIn,
}) => {
	const me = await createUser();
	const label = (n: number) => {
		return `再試行の投稿 ${String(n).padStart(2, "0")}`;
	};
	await services.supabase.insertRows(
		"posts",
		Array.from({ length: 21 }, (_, i) => {
			return {
				user_id: me.id,
				content: label(i + 1),
				created_at: new Date(Date.UTC(2026, 0, 1, 0, i + 1)).toISOString(),
			};
		}),
	);
	await signIn(me);
	let failing = true;
	await browser.route({ method: "GET", url: /\/api\/posts\/timeline\?.*cursor=/ }, (route) => {
		if (failing) {
			return route.fulfill({ status: 500, json: { message: "次のページを読めませんでした。" } });
		}
		return route.fallback();
	});

	await app.open("/");
	await expect(postCard(screen, label(21))).toBeVisible();

	await screen.scrollTo("bottom");

	const more = screen.getByRole("button", "続きを読み込む");
	await expect(more).toBeVisible();
	await expect(postCard(screen, label(1))).toHaveCount(0);

	failing = false;
	await more.click();

	await expect(postCard(screen, label(1))).toBeVisible();
	await expect(screen.getByRole("article")).toHaveCount(21);
});
