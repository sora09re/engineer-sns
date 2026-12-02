# 検索

ユーザーは、検索ページでキーワードを入れ、本文に含む投稿と、名前・ユーザーネームに含むアカウントをタブで切り替えて見られる。

## Sub-features

- `search-posts`: キーワードを本文に含む投稿が、既定のタブに出る。
- `search-accounts`: `アカウント` タブで、名前にキーワードを含むアカウントが出て、含まないアカウントは出ない。

## How to get to it (user POV)

- サイドバーの `検索` リンク（`/search`）。

## Driving it with lib.mts

Preconditions:

- `doctor` がすべて `ok`。
- `const keyword = \`kw${crypto.randomUUID().slice(0, 8)}\``。`const me = await createUser(); const author = await createUser({ name: \`著者 ${keyword}\` })`、`insertRows("posts", [{ user_id: author.id, content: \`検索される投稿 ${keyword}\` }])`、`signIn(page, me)`。

- **開く。** `page.getByRole("navigation").getByRole("link", { name: "検索" }).click()`。タイトル `検索 | Engineer-SNS`。
- **投稿（`search-posts`）。** `getByPlaceholder("キーワード検索").fill(keyword)`。`postCard(page, \`検索される投稿 ${keyword}\`)` が見える。
- **アカウント（`search-accounts`）。** `getByRole("tab", { name: "アカウント" }).click()`。`getByRole("tabpanel").getByText(\`@${author.username}\`)` が見え、`@${me.username}` は 0 件。
- **証拠。** 入力前、投稿のタブ、アカウントのタブで `evidence.step`。検索は読むだけなので DB の確認は要らない。

## Gotchas

- 入力から結果までに遅延がある。結果は `expect(...).toBeVisible()` で待ち、固定の sleep を入れない。
- 共有 DB に他の run の投稿があるので、キーワードは必ず一意にする。シードの単語で検索すると件数が読めない。
