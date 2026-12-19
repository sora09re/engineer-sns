# フォロー

ユーザーは、他人のプロフィールからその人をフォローして解除でき、フォロワー数・フォロー一覧・自分のタイムラインにその結果が出る。

## Sub-features

- `follow-toggle`: `フォロー` で `フォロー中` になり、ホバーで `フォロー解除`、押すと `フォロー` に戻る。
- `follow-count`: フォロワー数のリンクが `0フォロワー` ⇄ `1フォロワー` に変わる。
- `follow-list`: フォロワー数のリンクからフォロー一覧に行き、`フォロワー` タブに自分が出る。`フォロー中` タブにはフォローしている人が出る。
- `follow-row`: フォロー一覧の各行の `フォロー` ボタンで、その行の人をフォロー・解除できる。自分の行にはボタンが無い。
- `follow-timeline`: フォローした人の投稿がホームのタイムラインに出る。
- `follow-not-found`: 存在しないユーザーのフォロー一覧は `ページが見つかりません。`。

## How to get to it (user POV)

- 他人のプロフィール（`/profile/<id>`。投稿カードの名前や、検索の `ユーザー` タブから行く）の `フォロー` ボタン。
- プロフィールの `…フォロワー` / `…フォロー中` リンク → `/profile/<id>/follows`。
- フォロー一覧の各行の `フォロー` ボタン。

## Driving it with lib.mts

Preconditions:

- `doctor` がすべて `ok`。
- `const me = await createUser(); const other = await createUser({ name: "フォローされる人" });`、`insertRows("posts", [{ user_id: other.id, content: otherPost }])`、`signIn(page, me)`。
- ホームに `otherPost` が出ていない（`postCard(page, otherPost)` が 0 件）。

- **フォロー（`follow-toggle`、`follow-count`）。** `page.goto(\`/profile/${other.id}\`)`。`const count = page.getByRole("link", { name: /フォロワー/ })`が`0フォロワー`。`getByRole("button", { name: "フォロー", exact: true }).click()`。`getByRole("button", { name: /フォロー中|フォロー解除/ })` が見え、`count`が`1フォロワー`。DB は `selectRows("follows", "follower_id=eq.<me>&followee_id=eq.<other>")` に 1 行。
- **一覧（`follow-list`）。** `count.click()`。タイトル `フォロー | Engineer-SNS`、`getByRole("tabpanel").getByText(\`@${me.username}\`)` が見える。
- **フォロー中のタブ。** `page.goto(\`/profile/${me.id}/follows\`)`、`getByRole("tab", { name: "フォロー中" }).click()`。`tabpanel`に`@${other.username}` が見える。
- **行のボタン（`follow-row`）。** 3 人目を `createUser()` で作り、`insertRows("follows", [{ follower_id: third.id, followee_id: other.id }])`。`/profile/<other>/follows` を開き、`tabpanel` で `@${third.username}` の行の `フォロー`（`exact: true`）を押す。行のボタンが `フォロー中` になり、`follows` に `me → third` の行ができる。もう一度押すと `フォロー` に戻り、行が消える。`@${me.username}` の行にはボタンが無い。
- **タイムライン（`follow-timeline`）。** `page.goto("/")`。`postCard(page, otherPost)` が見える。
- **解除。** プロフィールに戻り、`フォロー中` ボタンに `hover()` するとテキストが `フォロー解除`。押すと `フォロー` に戻り、`count` が `0フォロワー`。DB の行が無い。
- **見つからない（`follow-not-found`）。** `page.goto("/profile/00000000-0000-0000-0000-000000000000/follows")`。`ページが見つかりません。` が見え、`tab` の `フォロワー` が無い。
- **証拠。** フォロー前・後・解除後のプロフィール、一覧、タイムラインで `evidence.step`。

## Gotchas

- `フォロー` は `exact: true` を付ける。付けないと `フォロー中` / `フォロー解除` のボタンにも当たる。
- 数のリンクは、テキストが `0フォロワー`（空白なし）、アクセシブルネームが `0 フォロワー`（空白あり）。`toHaveText` と `getByRole(..., { name })` で書き方を変える。
- フォローと解除が成功しても通知は出ない（失敗したときだけ出る）。結果はボタンと数で見る。
- 自分の `フォロー中` タブで行のボタンを押して解除すると、一覧が取り直されて行ごと消える。行のボタンを押し直す手順は、他人の `フォロワー` タブで 3 人目の行を使う。
- `フォロー中` と `フォロー解除` はホバーで入れ替わる同じボタン。名前は正規表現で取る。
- 自分のプロフィールにはフォローボタンが無い。必ず別のユーザーを作る。
- `follow-not-found` は存在しない ID を開くので、`log.txt` に `Failed to load resource: ... 404` が 1 件出る。意図したもので、不具合ではない。
