# プロフィール

ユーザーは、自分のプロフィールページから名前・自己紹介・場所・ウェブサイト・画像を編集し、その結果がプロフィールとサイドバーに出る。入力が不正なら理由が出て保存できない。

## Sub-features

- `profile-edit`: 名前・自己紹介・場所・ウェブサイトを変えて保存し、プロフィールとサイドバーに出る。ウェブサイトはリンクになる。
- `profile-validate`: 名前を空白だけにすると `名前を入力してください。` が出て `保存` が無効、入れ直すと保存できる。
- `profile-website`: ウェブサイトが `http://` か `https://` で始まらないと `ウェブサイトは http:// か https:// で始まる URL を入力してください。` が出て `保存` が無効。
- `profile-empty-null`: 任意の項目（自己紹介・場所・ウェブサイト）を空か空白だけにして保存すると、DB には `""` ではなく `null` で入り、表示から消える。
- `profile-discard`: 保存せずに閉じて開き直すと、今の値から始まる。
- `profile-image`: 画像をアップロードし、Storage の公開 URL の画像がプロフィールに出る。

## How to get to it (user POV)

- サイドバーの `プロフィール` リンク → `プロフィールを編集` ボタン。
- 他人のプロフィール（`/profile/<id>`）には編集ボタンが無い。

## Driving it with lib.mts

Preconditions:

- `doctor` がすべて `ok`。
- `createUser()` → `signIn` → `page.getByRole("navigation").getByRole("link", { name: "プロフィール" }).click()`。タイトルが `プロフィール | Engineer-SNS`。

- **編集（`profile-edit`）。** `getByRole("button", { name: "プロフィールを編集" }).click()`。`const dialog = page.getByRole("dialog", { name: "プロフィールを編集" })`。`dialog.getByLabel("名前").fill(...)`、`getByLabel("自己紹介")`、`getByLabel("場所")`、`getByLabel("ウェブサイト")`（`https://...`）に入れ、`dialog.getByRole("button", { name: "保存" }).click()`。通知 `更新に成功しました！`、ダイアログが閉じ、`main` に新しい名前・自己紹介・場所と、ウェブサイトのリンク（`main.getByRole("link", { name: url })` の `href` が同じ URL）、`navigation` に新しい名前。DB は `selectRows("users", "id=eq.<id>&select=name,bio,location,website,profile_image_url")`。
- **入力の検証（`profile-validate`）。** 名前に `"  "` を入れる。`dialog.getByRole("alert")` が `名前を入力してください。`、`保存` が無効。名前を入れ直すと alert が消え、`保存` が有効になり、保存できる。
- **ウェブサイトの検証（`profile-website`）。** `ウェブサイト` に `example.com` を入れる。`dialog.getByRole("alert")` が `ウェブサイトは http:// か https:// で始まる URL を入力してください。`、`保存` が無効。
- **空は null（`profile-empty-null`）。** `ウェブサイト` を `""`、`場所` を `"   "` にして保存する。通知の後、`main` からウェブサイトのリンクが消え、`selectRows` の `location` と `website` が `null`。
- **破棄（`profile-discard`）。** 名前を書き換えて `Escape`。フォーカスが `プロフィールを編集` に戻る。`Enter` で開き直すと、名前は書き換える前の値。DB は変わっていない。
- **画像（`profile-image`）。** `dialog.locator('input[type="file"]').setInputFiles({ name: "avatar.png", mimeType: "image/png", buffer })`（`buffer` は本物の PNG。`e2e/flows/profile.e2e.ts` の `solidPng` を写して使う）。プレビュー `dialog.getByRole("img", { name: "Profile image" })` の `src` が `blob:`。`保存` 後、`main` の `getByRole("img", { name: "プロフィール画像" })` の `src` が `/storage/v1/object/public/profile_image/<user id>/<uuid>.png` で、`naturalWidth` が元の幅。
- **証拠。** ダイアログを開いた状態と保存後で `evidence.step`。DB の行を `evidence.note`。

## Gotchas

- ダイアログは Mantine のモーダルで、閉じるアニメーションがある。閉じたことは `toBeHidden()` で待つ。
- `場所` で `Enter` を押してもフォームが送信される（e2e はこの経路を使う）。ボタンを押す経路とは別の入口として扱う。
- 画像のプレビューは `Profile image`（英語）、保存後の表示は `プロフィール画像`（日本語）。名前が違う。
- 保存を続けると、前の `更新に成功しました！` が消える前に次が出て、`alert` が 2 件になる。`page.getByRole("alert")` を直接使わず、`notification()`（一番新しい通知を返す）で見る。
- ダイアログには `ユーザーネーム` の欄もある。他人が使っているユーザーネームにすると保存できない。
- アップロードした画像は Storage に残る。`down` はアカウントを消すが、Storage のファイルは消さない。
