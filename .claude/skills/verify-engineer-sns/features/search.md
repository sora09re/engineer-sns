# 検索

ユーザーは、検索ページでキーワードを入れ、本文に含む投稿と、名前・ユーザーネーム・自己紹介に含むアカウントをタブで切り替えて見られる。大文字と小文字は区別しない。

## Sub-features

- `search-posts`: キーワードを本文に含む投稿が、既定のタブに出る。コメント（返信）は本文が合っても出ない。
- `search-accounts`: `アカウント` タブで、名前・ユーザーネーム・自己紹介のどれかにキーワードを含むアカウントが出て、含まないアカウントは出ない。

## How to get to it (user POV)

- サイドバーの `検索` リンク（`/search`）。

## Driving it with lib.mts

Preconditions:

- `doctor` がすべて `ok`。
- `const keyword = \`kw${crypto.randomUUID().slice(0, 8)}\``。`const me = await createUser(); const author = await createUser({ name: \`著者 ${keyword}\` })`、`insertRows("posts", [{ user_id: author.id, content: \`検索される投稿 ${keyword}\` }])`、`signIn(page, me)`。
- 返信を除くことも見るなら、その投稿の `id` を `selectRows` で取り、`parent_post_id` にその `id` を入れた `返信 ${keyword}` の行も入れる。自己紹介で当たることを見るなら、`createUser({ withProfile: false })` の後に `insertRows("users", [{ id, name, username, email, bio: \`自己紹介 ${keyword}\` }])` で入れる。

- **開く。** `page.getByRole("navigation").getByRole("link", { name: "検索" }).click()`。タイトル `検索 | Engineer-SNS`。
- **投稿（`search-posts`）。** `getByPlaceholder("キーワード検索").fill(keyword)`。`postCard(page, \`検索される投稿 ${keyword}\`)` が見え、`返信 ${keyword}` のカードは 0 件。キーワードを大文字にしても同じ結果になる。
- **アカウント（`search-accounts`）。** `getByRole("tab", { name: "アカウント" }).click()`。`getByRole("tabpanel").getByText(\`@${author.username}\`)` と自己紹介で当たったアカウントが見え、`@${me.username}` は 0 件。
- **証拠。** 入力前、投稿のタブ、アカウントのタブで `evidence.step`。検索は読むだけなので DB の確認は要らない。

## Gotchas

- 入力から結果までに遅延がある。結果は `expect(...).toBeVisible()` で待ち、固定の sleep を入れない。
- キーワードは URL に入らない。結果が 0 件のときの文言は無く、何も出ない。
- 共有 DB に他の run の投稿があるので、キーワードは必ず一意にする。シードの単語で検索すると件数が読めない。
