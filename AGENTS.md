## Agent skills

### Issue tracker

GitHub Issues（sora09re/engineer-sns）を `gh` CLI で使う。See `docs/agents/issue-tracker.md`.

### Triage labels

デフォルトの 5 ラベル（needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix）を名前を変えずにそのまま使う。

### Domain docs

single-context（ルートの `GLOSSARY.md`）。See `docs/agents/domain.md`.

## Oracle テスト

`*.oracle.test.ts` は `@tanstack/oracles` の oracle。法則（law）を独立した model と比べて確かめる。

- oracle を作る・変える前と、oracle が `owns` に持つ production のコードを変える前に、`packages/shared/node_modules/@tanstack/oracles/skills/oracles-design/SKILL.md` を全部読んで従う。
- 法則の追加と変更は提案にとどめ、メンテナーの承認を取る。
- 実行は `pnpm oracles`（gap check。oracle とミュータントをまとめて流す）。gap は残さない。
