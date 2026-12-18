# 検索

ユーザーは、検索ページでキーワードを入れ、本文に含む投稿と、名前・ユーザーネーム・自己紹介に含むユーザーをタブで切り替えて見られる。大文字と小文字は区別しない。

## Sub-features

- `search-posts`: キーワードを本文に含む投稿が、既定のタブに出る。コメント（返信）は本文が合っても出ない。
- `search-accounts`: `ユーザー` タブで、名前・ユーザーネーム・自己紹介のどれかにキーワードを含むユーザーが出て、含まないユーザーは出ない。

## How to get to it (user POV)

- サイドバーの `検索` リンク（`/search`）。
- キーワードとタブを URL で直接開く（`/search?q=<keyword>&tab=user`）。

## Driving it with lib.mts

Preconditions:

- `doctor` がすべて `ok`。
- `const keyword = \`kw${crypto.randomUUID().slice(0, 8)}\``。`const me = await createUser(); const author = await createUser({ name: \`著者 ${keyword}\` })`、`insertRows("posts", [{ user_id: author.id, content: \`検索される投稿 ${keyword}\` }])`、`signIn(page, me)`。
- 返信を除くことも見るなら、その投稿の `id` を `selectRows` で取り、`parent_post_id` にその `id` を入れた `返信 ${keyword}` の行も入れる。自己紹介で当たることを見るなら、`createUser({ withProfile: false })` の後に `insertRows("users", [{ id, name, username, email, bio: \`自己紹介 ${keyword}\` }])` で入れる。

- **開く。** `page.getByRole("navigation").getByRole("link", { name: "検索" }).click()`。タイトル `検索 | Engineer-SNS`。
- **投稿（`search-posts`）。** `getByPlaceholder("キーワード検索").fill(keyword)`。`postCard(page, \`検索される投稿 ${keyword}\`)` が見え、`返信 ${keyword}` のカードは 0 件。キーワードを大文字にしても同じ結果になる。
- **ユーザー（`search-accounts`）。** `getByRole("tab", { name: "ユーザー" }).click()`。URL に `tab=user` が付く。`getByRole("tabpanel").getByText(\`@${author.username}\`)` と自己紹介で当たったユーザーが見え、`@${me.username}` は 0 件。
- **証拠。** 入力前、投稿のタブ、ユーザーのタブで `evidence.step`。検索は読むだけなので DB の確認は要らない。

## Gotchas

- 入力から結果までに遅延がある。結果は `expect(...).toBeVisible()` で待ち、固定の sleep を入れない。
- 入力は 300ms 後に、前後の空白を除いて URL の `q` に入る（空なら `q` は消える）。`ユーザー` タブを選ぶと `tab=user` が付き、`投稿` タブでは `tab` が消える。どちらも履歴を積まずに URL を置き換えるので、戻るで検索前のページへ戻る。
- `/search?q=<keyword>&tab=user` を直接開くと、入力欄とタブがその値で始まる。`tab` が `user` 以外なら `投稿` タブになる。
- 結果が 0 件のときの文言は無く、何も出ない。
- 共有 DB に他の run の投稿があるので、キーワードは必ず一意にする。シードの単語で検索すると件数が読めない。
