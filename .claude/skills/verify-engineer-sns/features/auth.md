# 登録とログアウト

未ログインのユーザーはログインページに送られる。ログインしたがユーザーの登録が済んでいないアカウントは新規ユーザー登録の画面に送られ、登録するとホームに進む。ログアウトするとログインが要るページに入れなくなる。

## Sub-features

- `auth-redirect`: 未ログインで `/` を開くと `/auth/signin`（`Githubでログイン` ボタン）。
- `auth-new-user`: プロフィールの無いアカウントは `/auth/new-user` に送られ、名前・ユーザーネーム・メールアドレス（必須）と、自己紹介・場所・ウェブサイト・画像（任意）を入れて `送信` するとホームに進み、サイドバーに名前が出る。成功の通知は出ない。
- `auth-new-user-validate`: ウェブサイトが `http://` か `https://` で始まらないと理由が出て `送信` が無効。他人が使っているユーザーネームで送ると、通知 `このユーザーネームはすでに使われています。` が出て画面に留まる。
- `auth-registered-redirect`: 登録済みのアカウントで `/auth/signin` や `/auth/new-user` を開くと `/` に送られる。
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
- **初回登録（`auth-new-user`）。** `const user = await createUser({ withProfile: false })`、`signIn`、`page.goto("/")`。URL `/auth/new-user`、タイトル `ユーザー新規登録 | Engineer-SNS`、`getByRole("alert")` が `名前を入力してください。`、`送信` が無効。`getByLabel("メールアドレス")` には最初から `user.email` が入っている。`getByLabel("名前")`・`getByLabel("ユーザーネーム")` に入れ、任意の項目（`自己紹介`・`場所`・`ウェブサイト`）は空か空白だけにして `getByRole("button", { name: "送信" }).click()`。タイトル `ホーム | Engineer-SNS`、`navigation` に名前と `@<username>`。DB は `selectRows("users", "id=eq.<id>&select=name,username,email,bio,location,website,profile_image_url")` で、任意の項目がすべて `null`（`""` ではない）。
- **初回登録の検証（`auth-new-user-validate`）。** 送信の前に `getByLabel("ウェブサイト").fill("example.com")`。`getByRole("alert")` が `ウェブサイトは http:// か https:// で始まる URL を入力してください。`、`送信` が無効。重複は、先に `createUser()` で作った別のユーザーの `username` を入れて送る。`notification(page, "このユーザーネームはすでに使われています。")` が見え、URL は `/auth/new-user` のまま。
- **登録済みの逆向き（`auth-registered-redirect`）。** 登録後に `page.goto("/auth/new-user")`、`page.goto("/auth/signin")`。どちらもタイトルが `ホーム | Engineer-SNS`。
- **ログアウト（`auth-sign-out`）。** `createUser()` → `signIn` → `/`。`getByRole("button", { name: "ログアウト" }).click()`。URL `/auth/signin`。`page.goto("/search")` でも `/auth/signin`。
- **GitHub（`auth-github`）。** 検証できない。外部のサイトで、`run` は外部への通信を遮断している。報告では「未検証」と書く。
- **証拠。** 各画面で `evidence.step`。

## Gotchas

- `signIn` は `/auth/signin` を開いてから `localStorage` にセッションを入れる。`auth-redirect` を見るときは `signIn` を呼ばない。
- ユーザーネームは一意。`user.username`（`verify_<8桁>`）を使う。
- `auth-new-user` は、本番では GitHub OAuth の後に来る画面。ここで確かめられるのは登録画面から先だけ。
- このページで `log.txt` に `console.error` が出たら、新しい問題として報告する。ただし、ユーザーネームの重複を試したときの `409 (Conflict)` が 1 件出るのは意図したもの。
