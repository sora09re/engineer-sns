# 登録とログアウト

未ログインのユーザーはログインページに送られる。ログインしたがユーザーの登録が済んでいないアカウントは新規ユーザー登録の画面に送られ、登録するとホームに進む。ログアウトするとログインが要るページに入れなくなる。

## Sub-features

- `auth-redirect`: 未ログインで `/` を開くと `/auth/signin`（`Githubでログイン` ボタン）。
- `auth-new-user`: プロフィールの無いアカウントは `/auth/new-user` に送られ、名前・ユーザーネームなどを入れて `送信` するとホームに進み、サイドバーに名前が出る。
- `auth-sign-out`: サイドバーの `ログアウト` で `/auth/signin` に戻り、`/search` などに入れない。
- `auth-github`: `Githubでログイン` から GitHub OAuth を通る。検証できない。

## How to get to it (user POV)

- 未ログインで任意のページを開く。
- GitHub でログインした初回（ここでは `createUser({ withProfile: false })` で代える）。
- サイドバーの `ログアウト` ボタン。

## Driving it with lib.mts

Preconditions:

- `doctor` がすべて `ok`。

- **誘導（`auth-redirect`）。** ログインせずに `page.goto("/")`。URL が `/auth/signin`、タイトル `ログイン | Engineer-SNS`、`getByRole("button", { name: "Githubでログイン" })` が見える。押さない。
- **初回登録（`auth-new-user`）。** `const user = await createUser({ withProfile: false })`、`signIn`、`page.goto("/")`。URL `/auth/new-user`、タイトル `ユーザー新規登録 | Engineer-SNS`、`getByRole("alert")` が `名前を入力してください。`、`送信` が無効。`getByLabel("名前")`・`getByLabel("ユーザーネーム")`・`getByLabel("メールアドレス")`・`getByLabel("自己紹介")` に入れて `getByRole("button", { name: "送信" }).click()`。タイトル `ホーム | Engineer-SNS`、`navigation` に名前と `@<username>`。DB は `selectRows("users", "id=eq.<id>&select=name,username")`。
- **ログアウト（`auth-sign-out`）。** `createUser()` → `signIn` → `/`。`getByRole("button", { name: "ログアウト" }).click()`。URL `/auth/signin`。`page.goto("/search")` でも `/auth/signin`。
- **GitHub（`auth-github`）。** 検証できない。外部のサイトで、`run` は外部への通信を遮断している。報告では「未検証」と書く。
- **証拠。** 各画面で `evidence.step`。

## Gotchas

- `signIn` は `/auth/signin` を開いてから `localStorage` にセッションを入れる。`auth-redirect` を見るときは `signIn` を呼ばない。
- ユーザーネームは一意。`user.username`（`verify_<8桁>`）を使う。
- `auth-new-user` は、本番では GitHub OAuth の後に来る画面。ここで確かめられるのは登録画面から先だけ。
- このページで `log.txt` に `console.error` が出たら、新しい問題として報告する。
