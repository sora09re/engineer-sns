# アプリケーション概要

コードスニペットを投稿することができるエンジニア向けSNSアプリ<br>
https://engineer-sns.vercel.app/

【ログイン情報 (採用担当者用)】<br>
ユーザー名：Engineer-1234<br>
パスワード：EngineerTestUser1234

# 機能一覧

- ユーザー認証(Supabase Auth / GitHub)
- プロフィール作成/編集
- 投稿
- 投稿へのコメント
- 投稿への"いいね"
- 検索(ユーザー,投稿)
- ユーザーのフォロー

# 使用技術 / ツール

- Solid 2 + Vite (Vite+)
- TanStack Router / TanStack Query
- TypeScript
- Tailwind CSS
- Hono（API サーバー） / Drizzle ORM
- Supabase (PostgreSQL, Auth, Storage, RLS)

# 構成

pnpm workspace のモノレポ。

| ディレクトリ      | 内容                                                               |
| ----------------- | ------------------------------------------------------------------ |
| `apps/web`        | SPA（Solid 2 + Vite）                                              |
| `apps/api`        | API サーバー（Hono）。本番は Vercel Functions で `/api/*` を受ける |
| `packages/shared` | FE と BE で共有する入力のルール                                    |
| `api/`            | Vercel Functions の入口（`apps/api` を公開するだけ）               |
| `supabase/`       | マイグレーション・シード・ローカルの Supabase の設定               |
| `e2e/`            | E2E / VRT（[e2e](https://e2e.com)）                                |

# ローカル開発

1. GitHub OAuth App を作成し、コールバック URL に `http://127.0.0.1:54321/auth/v1/callback` を設定する
2. `supabase/.env` に `SUPABASE_AUTH_EXTERNAL_GITHUB_CLIENT_ID` と `SUPABASE_AUTH_EXTERNAL_GITHUB_SECRET` を書く
3. `echo '[]' > supabase/signing_keys.json && pnpm exec supabase gen signing-key --algorithm ES256` で JWT の署名鍵を作る（初回のみ。`gen signing-key` は `supabase/signing_keys.json` に直接書き込み、ファイルがないとエラーになる）
4. `pnpm exec supabase start` でローカルの Supabase を起動する（マイグレーションとシードが適用される）
5. `apps/web/.env.example` と `apps/api/.env.example` をそれぞれ `.env.local` にコピーし、`supabase status` に表示される値を設定する
6. `pnpm dev` で web（http://localhost:5173）と API（http://localhost:8787）を起動する。web の `/api` は API に転送される

```sh
pnpm check      # format / lint
pnpm typecheck  # 型チェック（全パッケージ）
pnpm test       # 単体テスト。API のテストは apps/api/.env.local の DATABASE_URL（ローカルの DB のみ）に対して、テストごとにロールバックして動く
pnpm oracles    # oracle テスト（@tanstack/oracles）をミュータントと合わせて流す。packages/shared の rules と apps/web の parseContent が対象。最後の行に出るパスに報告（summary.md）がある
```

スキーマを変えたら（`supabase/migrations` に SQL を足したら）、`apps/api/src/infrastructure/db/schema.ts` も合わせて直す。直し忘れて列の名前・型・NOT NULL がずれると、`pnpm test` の `apps/api/src/test/schema.test.ts` が落ちる。

# E2E / VRT

ローカルの Supabase を起動した状態で実行する（[e2e](https://e2e.com)、設定は `e2e.config.ts`）。web と API は毎回このチェックアウトのものを、開発用とは別のポート（web 5179、API 8788）で起動するので、`pnpm dev` を動かしたままでもよい。そのポートがほかで使われていると、エラーで止まる。

```sh
pnpm exec e2e-web install chromium  # 初回のみ（無ければ実行時にも入る）
pnpm e2e         # 動きの確認。合否の判定に使う
pnpm vrt         # 見た目の確認。e2e/vrt/pages.e2e.ts-snapshots と比べる
pnpm vrt:update  # 手元の基準を撮り直す
```

- 失敗したテストのトレースは `.e2e/results/` に残る（`trace.md` とトレースのページ）
- テスト用のアカウント（`e2e-*@example.com` / `vrt-*@example.com`）は実行のたびに作り直す。VRT は固定のデータ（`e2e/support/vrt-fixtures.ts`）だけを撮る
- service role key は `supabase status` から取る。別のディレクトリから起動した Supabase を使うときは `E2E_SUPABASE_WORKDIR=<dir>` を付けるか、`E2E_SUPABASE_SERVICE_ROLE_KEY` で直接渡す
- ほかのローカル Supabase などで Docker の負荷が高いと、テストが止まることがある。使っていないものは止めてから実行する
- 文字の描画は OS で変わるので、コミットする基準は CI の Linux で撮った `*-linux.png` だけにする。手元の macOS で撮った `*-darwin.png` は gitignore してあり、手元で前後を比べるのに使う

# CI

GitHub Actions（`.github/workflows/ci.yml`）で、PR ごとに lint・型チェック・単体テスト・E2E・VRT を流す。

VRT の差分は意図した変更なら、CI が撮り直した基準を取り込んでコミットする。VRT が落ちると CI は基準を撮り直し、`vrt-snapshots` というアーティファクトに上げる。差分の画像は `e2e-results-*` のアーティファクト（`*-actual.png` / `*-expected.png` / `*-diff.png`）で見られる。

```sh
gh run download <run-id> -n vrt-snapshots -D e2e/vrt/pages.e2e.ts-snapshots
```

ワークフローが使うアクションは `.github/workflows/actions.lock` でコミットに固定している（[workflow dependency lockfiles](https://docs.github.com/ja/actions/concepts/security/workflow-dependency-lockfiles)）。アクションを足したり版を変えたりしたら、ロックファイルを更新してからコミットする。手で編集しない。Dependabot の PR はロックファイルも更新する。

```sh
gh extension install github/gh-actions-lock  # 初回のみ
gh actions-lock           # ワークフローのアクションを固定し、ロックファイルを更新する
gh actions-lock --verify  # 確認だけ（CI でも流している）
```
