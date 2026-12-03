---
name: verify-engineer-sns
description: Engineer-SNS の web アプリ（React SPA + Hono API + ローカル Supabase）を、このチェックアウトから専用ポートで起動し、Playwright でユーザーと同じ操作をして、スクリーンショット・ARIA スナップショット・DB の行を証拠として残す。変更が実際のアプリで動くかを確かめたいとき、e2e テストに無い操作を試したいとき、見た目や挙動の証拠を PR に添えたいときに使う。
---

# Engineer-SNS を動かして確かめる

対象はブラウザの web UI（`apps/web`）。UI は `/api/*` を Hono の API（`apps/api`）に送り、API と UI はどちらもローカルの Supabase（Postgres・Auth・Storage）を使う。UI 以外の入口はない（CLI もモバイルもない）。API を直接叩くのは証拠の補強だけにし、合否は UI の操作で決める。

すべてのコマンドはリポジトリのルートで実行する。ヘルパーは `.claude/skills/verify-engineer-sns/scripts/` にある。以下では `V=.claude/skills/verify-engineer-sns/scripts/verify.sh` と書く。

## 何を共有し、何を分けるか

- **Supabase は 1 つを共有する。** `supabase/config.toml` の `project_id` とポート（API 54321、DB 54322）が固定なので、2 つ目は立てられない。`up` は、どこかのチェックアウトから起動済みの Supabase（コンテナ `supabase_db_engineer-sns`）があればそれを使い、無ければこのチェックアウトから起動する。共有の DB を汚さないよう、検証用のアカウントは必ず `verify-` で始まるメールで作る。`down` はそれらを消す（投稿・いいね・フォローは外部キーの `on delete cascade` で一緒に消える）。
- **web と API はこの run 専用に起動する。** web は 5189、API は 8798（`VERIFY_WEB_PORT` / `VERIFY_API_PORT` で変えられる）。開発用（5173 / 8787）や e2e 用（5179 / 8788）と重ならないので、`pnpm dev` や `pnpm e2e` と同時に動かせる。
- 自分が起動していない web / API を操作しない。`doctor` がポートの持ち主を確かめる。

## 起動（Launch）

```sh
$V up
```

`[verify] 準備完了: web http://localhost:5189  API http://localhost:8798` が出たら使える。`up` がやること:

1. `node_modules` が無ければ `pnpm install --frozen-lockfile`。
2. Supabase を探す。無ければ CI と同じ手順で起動する（`supabase/signing_keys.json` が無ければ作り、GitHub OAuth の環境変数が無ければ `dummy` を渡し、使わないサービスを `-x` で外す）。マイグレーションとシードは `supabase start` が流す。
3. `supabase status -o env` の値を `.verify/run/state.env` に書く。`.env.local` は書かない・読まない（値は環境変数で渡す。Vite も API の `--env-file-if-exists` も、環境変数を優先する）。
4. Supabase Auth の `/auth/v1/health` が 200 になるまで待つ。
5. API と web をそれぞれ独立したプロセスグループで起動し（PID は `.verify/run/{api,web}.pid`、ログは `.verify/run/{api,web}.log`）、未ログインの `/api/posts/timeline` が API 直と web のプロキシ経由の両方で 401 を返すまで待つ。401 は「API がルーティングと認証まで動いている」ことを示す。200 を待つと永遠に終わらない。

すでに起動していると `up` は止まる。先に `doctor` で状態を見て、必要なら `down` する。

## 健康診断（Doctor）

何かおかしいと思ったら、まずこれを実行する。読むだけで何も変えない。

```sh
$V doctor
```

すべて `ok` なら操作してよい。見るのは、API と web のプロセスが生きていること、5189 / 8798 を持っているのがこの run のプロセスグループであること、Supabase Auth が応答すること、service role key が admin API に通ること、web 経由の API が 401 を返すこと、起動したときのコミットが今の `HEAD` と同じこと。コミットの行が `FAIL` なら、web は Vite の HMR で追従しているが API（`tsx watch`）が古い可能性があるので、`down` と `up` をやり直す。

最後の行は、共有の Supabase にこのチェックアウトの `supabase/migrations/` がすべて入っているかを見る。足りなくても `doctor` は失敗せず、`warn` と足りないバージョンを出す。扱いは「はまりどころ」を参照。

## 操作（Drive）

操作は Playwright のスクリプトで書く。`scripts/lib.mts` が起動済みの run の値を読み、ブラウザの起動・外部への通信の遮断・証拠の保存をまとめて引き受ける。スクリプトは `.verify/scripts/` に置き（`.verify/` は gitignore 済み）、Node で直接実行する（Node 24 が型を剥がすので、ビルドは要らない）。

```ts
// .verify/scripts/post-home.mts
import {
	createUser,
	expect,
	notification,
	postCard,
	run,
	selectRows,
	signIn,
} from "../../.claude/skills/verify-engineer-sns/scripts/lib.mts";

await run("post-home", async ({ page, evidence }) => {
	const user = await createUser();
	await signIn(page, user);
	await page.goto("/");
	await expect(page).toHaveTitle("ホーム | Engineer-SNS");
	const content = `検証の投稿 ${crypto.randomUUID().slice(0, 8)}`;
	const main = page.getByRole("main");
	await main.getByPlaceholder("今どうしてる？").fill(content);
	await evidence.step("filled");
	await main.getByRole("button", { name: "投稿する" }).click();
	await expect(notification(page, "投稿に成功しました！")).toBeVisible();
	await expect(postCard(page, content)).toBeVisible();
	await evidence.step("posted");
	await page.reload();
	await expect(postCard(page, content)).toBeVisible();
	await evidence.step("after-reload");
	const rows = await selectRows("posts", `user_id=eq.${user.id}&select=id,content,parent_post_id`);
	evidence.note("db posts", rows);
	expect(rows).toEqual([expect.objectContaining({ content, parent_post_id: null })]);
});
```

```sh
node .verify/scripts/post-home.mts   # 終了コード 0 が PASS。最後に evidence: <dir> を出す
VERIFY_HEADED=1 node .verify/scripts/post-home.mts   # ブラウザを見ながら動かす
```

`lib.mts` が出すもの:

| 名前                                                   | 役目                                                                                                                                                                                                       |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `run(feature, body, { colorScheme })`                  | ブラウザ（Chromium、1280×800、`ja-JP`、Asia/Tokyo、既定はライト）を開き、`localhost` / `127.0.0.1` 以外への通信を遮断して `body({ page, evidence })` を呼ぶ。失敗しても証拠を書いてから終了コード 1 にする |
| `createUser({ withProfile, name })`                    | `verify-<8桁>@example.com` のアカウントを Auth の admin API で作る。`withProfile` が既定の `true` なら `public.users` の行も入れる（`false` だと初回登録の画面に送られる）                                 |
| `signIn(page, user)`                                   | パスワードでセッションを取り、`localStorage` に入れる。GitHub OAuth は通らない（下の「ログイン」を参照）                                                                                                   |
| `insertRows(table, rows)` / `selectRows(table, query)` | 前提データを入れる、副作用を読む。service role で PostgREST を叩く。`query` は PostgREST の書き方（`user_id=eq.<id>&select=...`）                                                                          |
| `postCard(page, text)` / `notification(page, message)` | 投稿カード（`article`）と通知（`alert`）を本文で絞る。通知は同じ文言が重なるので、一番新しいもの（`.last()`）を返す                                                                                        |
| `evidence.step(label)` / `evidence.note(label, data)`  | その時点の全画面スクリーンショットと ARIA スナップショットを撮る / ログに値を書く                                                                                                                          |
| `state`                                                | `.verify/run/state.env` の中身（`VERIFY_WEB_URL` など）                                                                                                                                                    |

### 安定した手がかり

e2e（`e2e/flows/*.e2e.ts`）と同じ手がかりを使う。座標や DOM の順番には頼らない。

- ページはタイトルで見分ける: `ホーム | Engineer-SNS`、`投稿 | Engineer-SNS`、`プロフィール | Engineer-SNS`、`フォロー | Engineer-SNS`、`検索 | Engineer-SNS`、`ログイン | Engineer-SNS`、`ユーザー新規登録 | Engineer-SNS`。
- サイドバーは `getByRole("navigation")`。中にリンク `ホーム` / `検索` / `プロフィール`、ボタン `投稿する` / `ログアウト` / `アカウントメニュー`。
- 本文は `getByRole("main")`。投稿欄は placeholder `今どうしてる？`（ラベル `投稿内容`）。
- 通知は `getByRole("alert")`。成功は `投稿に成功しました！`、`コメントに成功しました！`、`更新に成功しました！`、`削除しました。`。
- 機能ごとの手がかりは `features/` のファイルにある。

### ログイン

本物のログインは GitHub OAuth だけで、検証では通せない（外部のサイトで、遮断している）。`signIn` が Supabase のパスワードログインでセッションを作って入れる。これは e2e と同じで、ログイン後の画面はすべて本物の経路で動く。「Githubでログイン」ボタンを押した後の流れを確かめる必要があるときは、検証できないと報告する。

## 証拠（Evidence）

`run` が `.verify/artifacts/<ISO 時刻>-<feature>/` に残すもの:

- `NN-<label>.png` と `NN-<label>.aria.yml`: `evidence.step` ごとの画面と ARIA スナップショット。
- `log.txt`: 機能名、起動したコミット、各ステップの URL とタイトル、`evidence.note` の値、`console.error` と未捕捉の例外、`result: PASS|FAIL ...`。
- `trace.zip`: Playwright のトレース。`pnpm exec playwright show-trace <dir>/trace.zip` で開ける。
- 失敗したら `failure.png`。

証拠の基準:

- **ユーザーの経路を通す。** クリックと入力で操作する。確かめたい操作そのものを `insertRows` や API 直叩きで済ませない。`insertRows` は「他人の投稿がある」「フォローされている」のような前提を作るときだけ使う。
- **操作の前と後を撮る。** 最後の画面だけでは足りない。操作の直前と結果の両方で `evidence.step` を呼ぶ。
- **副作用を別の見え方で確かめる。** 書き込む操作なら、再読み込みや別のページで残っていることを見て、`selectRows` で DB の行も `evidence.note` に残す。アップロードは Storage の URL と画像の実寸まで見る。
- **モックしない。** 外部への通信の遮断は、本番でも外部のサービス（GitHub、外部の画像）に依存しない境界だから許される。それ以外の `page.route` で応答を差し替えた結果は、検証の証拠にしない。
- 報告には、PASS/FAIL、証拠のディレクトリ、確かめた入口（`features/` の sub-feature の ID）を書く。確かめていない入口を、別の入口で確かめたことにしない。

## 片付け（Cleanup）

```sh
$V down
```

`verify-` で始まるアカウント（とそれに紐づく行）を消し、この run が起動した web と API のプロセスグループだけを止める。Supabase は、この run が起動したときだけ止める（共有していたものは止めない）。この run が作った `supabase/signing_keys.json` も消す。`.verify/run/state.env` を消す。

`.verify/artifacts/` と `.verify/scripts/` は消さない。証拠はそこに残る。失敗した試行の後も必ず `down` する。プロセス名で kill しない（`pkill node` などは、ユーザーの `pnpm dev` を殺す）。

## 機能マップ

`features/README.md` が索引。検証の前に該当するファイルを読み、そこに書いた入口をすべて通す。アプリの変更でマップが古くなったら、`/pstack:maintain-verification-skill` で直す。

## はまりどころ

- 本体のチェックアウト（`supabase/.temp/` に本番にリンクしたバージョン指定がある）から Supabase を起動し直すと失敗することがある。`up` が Supabase を起動するのは、どこにも動いていないときだけで、そのときはこのチェックアウトの設定を使う。このチェックアウトに `supabase/.temp/` があり起動に失敗したら、`.temp` のバージョン指定のファイル（`gotrue-version`、`postgres-version`、`rest-version`、`storage-version`、`storage-migration`）を一時的によけて `up` し、終わったら戻す。
- 共有の Supabase は、それを起動したチェックアウトのマイグレーションしか入っていない。`doctor` が `warn` を出したら、足りないマイグレーションのファイルを読む。データを直すだけ（テーブル・列・RLS・関数を変えない）なら、そのまま検証してよい。スキーマを変えるものなら、結果を信用しない。共有の Supabase に勝手に当てず、ユーザーに伝えて判断を仰ぐ。
- `pnpm e2e` の global setup は `e2e-` / `vrt-` のアカウントを消す。`verify-` は消さないので、同時に流しても互いのデータは消えない。
- Docker の負荷が高いと Supabase の応答が遅れ、`expect` の既定 5 秒で落ちることがある。`doctor` で Supabase が応答するかを見て、使っていない別のコンテナを止める。
- Vite の初回アクセスは依存の最適化で遅い。`up` の待ちは 90 秒まで。それでも落ちたら `.verify/run/web.log` を見る。
