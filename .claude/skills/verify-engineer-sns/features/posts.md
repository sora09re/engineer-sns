# 投稿

ユーザーは、コードを含む短い文章を投稿し、タイムラインと投稿の詳細で読み、いいねとコメントを付け、自分の投稿とコメントを消せる。

## Sub-features

- `post-home`: ホームの投稿欄から投稿し、タイムラインの先頭に出る。
- `post-shortcut`: 投稿欄・コメント欄で `Cmd+Enter`（Mac 以外は `Ctrl+Enter`）を押すと、ボタンと同じく送信する。
- `post-modal`: サイドバーの `投稿する` ボタンのモーダルから投稿する。
- `post-code`: ` ```ts ` のコードブロックがハイライトされて表示される。
- `post-like`: いいねを付けて外せ、数が再読み込み後も残る。
- `post-comment`: 投稿の詳細でコメントし、コメント一覧とホームのコメント数に出る。
- `post-delete`: 投稿メニューの `削除` から確認の `削除する` を押すと、タイムラインまたは詳細から消える。詳細で消すと前のページ（無ければホーム）に戻る。
- `comment-delete`: 詳細でコメントを消しても詳細に留まる。

## How to get to it (user POV)

- ホーム（`/`）の上部の投稿欄。
- サイドバーの `投稿する` ボタン（どのページからでも）。
- 投稿の本文を押して開く投稿の詳細（`/posts/<id>`）。
- 投稿欄・コメント欄での `Cmd+Enter` / `Ctrl+Enter`。
- 投稿カードの `いいね` / `コメント` / `投稿メニュー`（`…`）。

## Driving it with lib.mts

Preconditions:

- `doctor` がすべて `ok`。
- `const user = await createUser(); await signIn(page, user); await page.goto("/")` の後、タイトルが `ホーム | Engineer-SNS`。

- **ホームから投稿（`post-home`）。** `page.getByRole("main").getByPlaceholder("今どうしてる？").fill(content)` の後 `getByRole("main").getByRole("button", { name: "投稿する" }).click()`。通知 `投稿に成功しました！`、`postCard(page, content)` が見え、投稿欄が空に戻る。`selectRows("posts", "user_id=eq.<id>&select=content,parent_post_id")` に 1 行（`parent_post_id` は `null`）。
- **ショートカット（`post-shortcut`）。** 投稿欄に入力して `page.keyboard.press("ControlOrMeta+Enter")`。`post-home` と同じくカードが出て、投稿欄が空に戻る。詳細のコメント欄でも同じキーで送れる。
- **モーダルから投稿（`post-modal`）。** `getByRole("navigation").getByRole("button", { name: "投稿する" }).click()`。`getByRole("dialog")` の中で同じ placeholder に入力し、ダイアログ内の `投稿する` を押す。ダイアログが閉じ、カードが見える。
- **コード（`post-code`）。** 本文に `` `${content}\n```ts\nconst answer: number = 42;\n``` `` を入れて投稿。`postCard(page, content).locator("pre")` が `const answer: number = 42;` を含み、中の `span` が 2 つ以上（ハイライトされている）。
- **いいね（`post-like`）。** カードの `getByRole("button", { name: "いいね", exact: true })` を押す。ボタンの名前が `いいねを取り消す`、テキストが `1`。`page.reload()` 後も `1`。もう一度押すと名前が `いいね`、テキストが `0`。DB は `selectRows("likes", "post_id=eq.<id>")`。
- **コメント（`post-comment`）。** カードの本文 `postCard(page, content).getByText(content).click()` で詳細へ（URL `/posts/<uuid>`、タイトル `投稿 | Engineer-SNS`）。`getByPlaceholder("コメント").fill(comment)`、`getByRole("button", { name: "コメントする" }).click()`。通知 `コメントに成功しました！` と `postCard(page, comment)`。`page.goto("/")` でホームのカードの `getByRole("link", { name: "コメント" })` が `1`。DB はコメントが `posts` の行で `parent_post_id` が親の ID。
- **投稿の削除（`post-delete`）。** カードの `getByRole("button", { name: "投稿メニュー" }).click()`、`page.getByRole("menuitem", { name: "削除" }).click()`。確認のモーダル `投稿を削除しますか？` が開くので `page.getByRole("button", { name: "削除する" }).click()`。通知 `削除しました。`、`postCard(page, content)` が 0 件。詳細で消したときはタイトルが `ホーム | Engineer-SNS` に戻る。DB の行が無い。
- **コメントの削除（`comment-delete`）。** 詳細でコメントのカードの `投稿メニュー` → `削除` → モーダル `投稿を削除しますか？` の `削除する`。コメントのカードが消え、タイトルは `投稿 | Engineer-SNS` のまま、親のカードは残る。
- **証拠。** 各操作の前後で `evidence.step`、DB の行を `evidence.note`。

## Gotchas

- `投稿する` ボタンはサイドバーと投稿欄の 2 つある。必ず `main`・`navigation`・`dialog` で絞る。
- 投稿欄が空か空白だけのあいだ、`投稿する` は無効で、`Cmd+Enter` も送らない。入力してから押す。
- `いいね` は `exact: true` を付ける。付けないと `いいねを取り消す` にも当たる。
- いいね・コメントの数は、ボタン・リンクのテキスト（数字だけ）で見る。
- タイムラインはフォローしている人と自分の投稿だけを出す。他人の投稿を出したいときは `follows` に行を入れるか、`follow.md` の手順でフォローする。
- 通知はしばらくすると消える。通知を見るのは、操作の直後に限る。
- 「前のページが無い」詳細は、`page.goto("/posts/<id>")` で直接開いて作る。タイムラインやプロフィールから本文を押して開いた詳細は「前のページがある」側になり、`page.reload()` しても履歴は残る（プロフィールから開いて再読み込みしてから消すと、プロフィールに戻る）。
