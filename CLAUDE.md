# CLAUDE.md

swfz の TIL ブログ（https://til.swfz.io）。Gatsbyで静的サイトを作り、Cloudflare Pagesに置く。検索とLike（記事への反応）はCloudflare Pages Functions + D1。

## コマンド

| 用途 | コマンド |
|---|---|
| 依存のインストール | `pnpm install --frozen-lockfile` |
| 開発サーバ | `pnpm dev`（Gatsby の develop。http://localhost:8000） |
| ビルド | `pnpm build`（`END_DATE` / `START_DATE` で対象記事の期間を絞れる。例 `END_DATE=2023-11-01 pnpm build`） |
| ユニットテスト | `pnpm test`（vitest） |
| 型チェック | `pnpm typecheck`（tsc。`functions/` は Workers の型を使うので `functions/tsconfig.json` で別に検査する） |
| ESLint | `pnpm lint:es` |
| Prettier のチェック | `pnpm lint:format`（整形は `pnpm format`） |
| 記事の textlint | `pnpm lint:md`（`content/blog` が対象） |
| VRT | `END_DATE=2023-11-01 pnpm build && pnpm vrt`（Playwright。初回は `pnpm playwright install` でブラウザを入れる。スナップショット更新は `pnpm vrt -u`） |
| ローカル D1 に検索インデックスを入れる | `pnpm sync-fts:local`（先に `pnpm build` で `public/search-index.json` を作っておく。ローカル D1（`.wrangler/`）へのマイグレーション適用 `pnpm d1:migrate:local` も中で行うので、クリーンな環境でもそのまま動く） |

- `pnpm lint:md` は既存記事に残っている指摘で exit 1 になる。書いた・直した記事は `pnpm exec textlint content/blog/entries/<dir>/index.md` のようにファイルを指定して確認する
- VRTは記事数で見た目が変わるので、2023-11-01以前の記事だけでビルドしてから比べる
- CI（`.github/workflows/ci.yml`）はbuild/typecheck/test/eslint/prettierを実行する。ビルドには `GOOGLE_ANALYTICS_TRACKING_ID`/`GOOGLE_TAGMANAGER_TRACKING_ID` にダミー値を入れている
- コミット時は husky（`.husky/pre-commit`）が lint-staged（`lint-staged.config.js`）を実行する

### エージェントが実行しないコマンド

以下は本番環境に作用するので実行しない。

- `pnpm sync-fts` — 本番D1（`--remote`）に検索インデックスを書き込む。ローカルD1に入れる `pnpm sync-fts:local` は可
- `deploy.sh` — Cloudflare Pagesのビルドで使うデプロイスクリプト。本番D1の同期も含む

## 前提

- Node のバージョンは `.node-version`、pnpm は `package.json` の `packageManager` に合わせる（corepack等）
- 環境変数はREADMEの「Environment」の表を参照する。ビルド時のトラッキングIDとビルド種別（`BUILD`）、対象記事の期間（`START_DATE`/`END_DATE`）がある

## 構成

| パス | 役割 |
|---|---|
| `src/pages/` | 固定ページ（トップ・タグ一覧・404 など） |
| `src/templates/` | 記事・タグ別・アーカイブのテンプレート。`gatsby-node.ts` の `createPages` から使う |
| `src/components/` | UI 部品（検索・Like・サイドバーなど）。テストは `__tests__/` |
| `src/mocks/` | 開発時に `/api/search` を MSW でモックするためのレスポンス |
| `gatsby-node.ts` | スキーマ定義とページ生成（`createPages`）。`onCreateNode` で `START_DATE`/`END_DATE` で記事を絞り込む。`onPostBuild` で検索用の `public/search-index.json` を出力する（`CONTENT_CHANGED=false` なら出さない） |
| `functions/api/` | Cloudflare Pages Functions（`search.ts` 検索、`like.ts` / `likes.ts` Like）。D1 を `DB` としてバインドする |
| `migrations/` | D1 のスキーマ（Like・記事の FTS5 テーブル） |
| `scripts/build-fts-sql.ts` | `public/search-index.json` から D1 に流し込む `public/fts.sql` を作る（`pnpm build:fts-sql`） |
| `content/blog/entries/` | 記事（1 記事 1 ディレクトリの `index.md`） |
| `vrt/` | Playwright の VRT とスナップショット |
