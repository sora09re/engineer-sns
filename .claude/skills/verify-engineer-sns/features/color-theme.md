# 色のテーマ

ユーザーは、サイドバーの自分のアカウントを押して開くメニューから、色のテーマをシステム・ライト・ダークのどれかに切り替えられる。選んだテーマは再読み込みしても残る。

## Sub-features

- `theme-open`: `アカウントメニュー` を押すと、`テーマ` の切り替えが出る。
- `theme-switch`: `ダーク` / `ライト` を選ぶと、画面の色がすぐ変わる。
- `theme-system`: `システム` を選ぶと、OS（ブラウザの `prefers-color-scheme`）に従う。表示中に OS の設定が変わっても、その場で追従する。
- `theme-persist`: 選んだテーマが再読み込み後も残る。

## How to get to it (user POV)

- サイドバーの下の、自分の名前とアバターのボタン（`アカウントメニュー`）。

## Driving it with lib.mts

Preconditions:

- `doctor` がすべて `ok`。
- `createUser()` → `signIn` → `page.goto("/")`。`run` の既定はライト（`colorScheme: "light"`）。

- **開く（`theme-open`）。** `page.getByRole("navigation").getByRole("button", { name: "アカウントメニュー" }).click()`。`page.getByText("テーマ")` と、3 つの選択肢（`getByText("システム")`・`ライト`・`ダーク`。いずれも見えないラベルで、アイコンにホバーすると `title` が出る）。
- **切り替え（`theme-switch`）。** `page.locator("label").filter({ hasText: "ダーク" }).click()`。`page.locator("html")` の `data-mantine-color-scheme` が `dark`、背景が暗い。`ライト` に戻すと `light`。
- **システム（`theme-system`）。** `run("theme", body, { colorScheme: "dark" })` で始め、`システム` を選ぶ。`data-mantine-color-scheme` が `dark`。`colorScheme: "light"` で始めると `light`。続けて `page.emulateMedia({ colorScheme: "dark" })` を呼ぶと、再読み込みせずに `dark` に変わる。選択中の選択肢は `getByRole("radio", { name: "システム" })` の `toBeChecked()` で見られる（押すのには使わない）。
- **残る（`theme-persist`）。** `ダーク` を選んで `page.reload()`。`data-mantine-color-scheme` が `dark` のまま。
- **証拠。** メニューを開いた状態、ダーク、ライト、再読み込み後で `evidence.step`。テーマは DB に入らず、`localStorage` のキー `mantine-color-scheme-value` に `auto`（システム）/ `light` / `dark` で入る。`page.evaluate(() => localStorage.getItem("mantine-color-scheme-value"))` を `evidence.note` に残す。`localStorage` 全体を残すと、ログインのセッションのトークンまで `log.txt` に入る。

## Gotchas

- 選択肢は Mantine の `SegmentedControl`。中身は radio の input で、見た目のラベルの下に隠れている。`getByRole("radio", ...).check({ force: true })` は `Element is outside of the viewport` で失敗する。必ず `label` を押す。
- メニューは Popover で、外側を押すと閉じる。続けて操作するときは開き直す。
- `run` はコンテキストごとに `localStorage` が空なので、前の run のテーマは持ち越されない。
- 見た目の基準は VRT（`pnpm vrt`）が持つ。ここではテーマが切り替わることだけを確かめる。
