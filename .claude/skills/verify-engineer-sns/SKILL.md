---
name: verify-engineer-sns
description: Engineer-SNS の web アプリ（Solid SPA + Hono API + ローカル Supabase）を、このチェックアウトから専用ポートで起動し、Playwright でユーザーと同じ操作をして、スクリーンショット・ARIA スナップショット・DB の行を証拠として残す。変更が実際のアプリで動くかを確かめたいとき、e2e テストに無い操作を試したいとき、見た目や挙動の証拠を PR に添えたいときに使う。
---

# Engineer-SNS を動かして確かめる

対象はブラウザの web UI（`apps/web`）。UI は `/api/*` を Hono の API（`apps/api`）に送り、API と UI はどちらもローカルの Supabase（Postgres・Auth・Storage）を使う。UI 以外の入口はない（CLI もモバイルもない）。API を直接叩くのは証拠の補強だけにし、合否は UI の操作で決める。

すべてのコマンドはリポジトリのルートで実行する。ヘルパーは `.claude/skills/verify-engineer-sns/scripts/` にある。以下では `V=.claude/skills/verify-engineer-sns/scripts/verify.sh` と書く。

## 何を共有し、何を分けるか

- **Supabase は 1 つを共有する。** `supabase/config.toml` の `project_id` とポート（API 54321、DB 54322）が固定なので、2 つ目は立てられない。`up` は起動済みのものがあればそれを使う。アカウントは `createUser` で作る（`verify-` のメールになり、`down` が消す）。
- **web と API はこの run 専用に起動する**（web 5189、API 8798）。`pnpm dev` や `pnpm e2e` と同時に動かせる。自分が起動していない web / API を操作しない。

## 起動（Launch）

```sh
$V up
```

`[verify] 準備完了: ...` が出たら使える。

### 遅延を足して動かす（`--slow`）

```sh
$V up --slow
```

web→API の往復に 170 ms、API→DB の往復に 150 ms を足す（`scripts/delay-proxy.mts`）。ポートは変わらないので、スクリプトはそのまま動く。証拠の `log.txt` に `slow: true` が出る。

次のときに使う。

- 待ち時間を測る、または縮める。クエリが 1 往復増えると 150 ms 増えるので、往復の数が時間に表れる。
- タイミングで起きる不具合を再現する。手元の DB はすぐ応答するので、取得と書き込みが重なる窓がほとんど開かない。

値は、関数がワシントン（iad1）、DB が東京にあったころの本番に合わせてある。今の本番（関数も DB も東京）の DB 往復はもっと短い。出た時間を本番の時間として報告しない。前後の比較に使う。

画面の描画の速さを測るときは、開発サーバーではなく本番ビルドで測る。開発ビルドの Solid は診断の分だけ遅い。

## 健康診断（Doctor）

何かおかしいと思ったら、まずこれを実行する。読むだけで何も変えない。

```sh
$V doctor
```

すべて `ok` なら操作してよい（`warn` の扱いは「はまりどころ」）。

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
- 報告には、PASS/FAIL、証拠のディレクトリ、確かめた入口（`features/` の sub-feature の ID）を書く。確かめていない入口を、別の入口で確かめたことにしない。

## 片付け（Cleanup）

```sh
$V down
```

失敗した試行の後も必ず `down` する。プロセス名で kill しない（`pkill node` などは、ユーザーの `pnpm dev` を殺す）。

## 機能マップ

`features/README.md` が索引。検証の前に該当するファイルを読み、そこに書いた入口をすべて通す。アプリの変更でマップが古くなったら、`/pstack:maintain-verification-skill` で直す。

## はまりどころ

- 本体のチェックアウト（`supabase/.temp/` に本番にリンクしたバージョン指定がある）から Supabase を起動し直すと失敗することがある。`up` が Supabase を起動するのは、どこにも動いていないときだけで、そのときはこのチェックアウトの設定を使う。このチェックアウトに `supabase/.temp/` があり起動に失敗したら、`.temp` のバージョン指定のファイル（`gotrue-version`、`postgres-version`、`rest-version`、`storage-version`、`storage-migration`）を一時的によけて `up` し、終わったら戻す。
- 共有の Supabase は、それを起動したチェックアウトのマイグレーションしか入っていない。`doctor` が `warn` を出したら、足りないマイグレーションのファイルを読む。データを直すだけ（テーブル・列・RLS・関数を変えない）なら、そのまま検証してよい。スキーマを変えるものなら、結果を信用しない。共有の Supabase に勝手に当てず、ユーザーに伝えて判断を仰ぐ。
- `pnpm e2e` の global setup は `e2e-` / `vrt-` のアカウントを消す。`verify-` は消さないので、同時に流しても互いのデータは消えない。
- Docker の負荷が高いと Supabase の応答が遅れ、`expect` の既定 5 秒で落ちることがある。`doctor` で Supabase が応答するかを見て、使っていない別のコンテナを止める。
- Vite の初回アクセスは依存の最適化で遅い。`up` の待ちは 90 秒まで。それでも落ちたら `.verify/run/web.log` を見る。
