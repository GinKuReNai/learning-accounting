# 日商簿記3級の学習プラットフォーム

[公開サイト](https://ginkurenai.github.io/learning-accounting/)

公開サイトは GitHub Pages で配信しています。`main` を更新すると、GitHub Actions が `npm run ci` で検証・ビルドし、成功した成果物を公開します。設定は `.github/workflows/pages.yml` にあります。進捗と付箋は、サイトを開いた端末・ブラウザに保存されます。

Phase 0〜5の設計資料と、Phase 6の全29章とPhase 7の年度別模試6回を収録した学習サイトです。公式出題範囲を年度別に管理し、初心者が企業活動から財務諸表の作成まで順に学べるようにしました。

| 確認したいこと | 資料 |
|---|---|
| 目的、現状、設計判断、自己レビュー、次フェーズ | [設計仕様](specs/project.md) |
| 試験制度、年度差分、出典 | [公式資料調査](specs/exam.md) |
| 部・章・全ページの学習目標 | [カリキュラム](curriculum/grade-3/lessons.json) |
| 概念と前提、初出教材 | [概念グラフ](curriculum/grade-3/concepts.json) |
| 年度別の出題項目と対応状況 | [区分表データ](curriculum/grade-3/syllabus.json)・[対応表](curriculum/grade-3/coverage.md) |
| 演習と模試の設計 | [演習計画](curriculum/grade-3/assessment-plan.json) |
| 90日での進め方 | [学習ロードマップ](specs/roadmap.md) |
| 執筆、演習、検証 | [編集基準](specs/editorial.md)・[テンプレート](specs/lesson-template.md) |
| Astro Starlightとデータ構成 | [技術アーキテクチャ](specs/architecture.md) |
| モデル選定、計測、中断と再開 | [生成運用](specs/production.md)・[初期キュー](tasks/backlog.json) |
| エージェント向け要点 | [AGENTS.md](AGENTS.md) |

[Phase 4の基準教材レビュー](tasks/reviews/phase-4.md)

[Phase 5のモデル比較と採用方針](tasks/comparison/results.md)

[Phase 6 第I部第1章の検証結果](tasks/reviews/phase-6-chapter-01.md)・[第2章の検証結果](tasks/reviews/phase-6-chapter-02.md)・[第3章の検証結果](tasks/reviews/phase-6-chapter-03.md)・[第4章の検証結果](tasks/reviews/phase-6-chapter-04.md)・[第5章の検証結果](tasks/reviews/phase-6-chapter-05.md)・[第6章の検証結果](tasks/reviews/phase-6-chapter-06.md)・[第7章の検証結果](tasks/reviews/phase-6-chapter-07.md)・[第8章の検証結果](tasks/reviews/phase-6-chapter-08.md)・[第9章の検証結果](tasks/reviews/phase-6-chapter-09.md)・[第10章の検証結果](tasks/reviews/phase-6-chapter-10.md)・[第11〜20章の検証結果](tasks/reviews/phase-6-chapters-11-20.md)・[第21〜29章の検証結果](tasks/reviews/phase-6-chapters-21-29.md)

[Phase 7の模試制作・検証記録](tasks/reviews/phase-7-mocks.md)

[Phase 8の出題範囲・学習導線の検証記録](tasks/reviews/phase-8.md)

## 教材を読む

5つの基準教材ではスライダーなどで数値を変え、取引や決算で変わる項目を確認できます。教材冒頭の「読書記録と付箋」で読了を記録し、ページ全体や見出しに付箋を付けられます。「学習進捗」では公開教材の読了状況、前回の見出しへの再開リンク、付箋一覧を確認できます。同じブラウザとサイトのアドレスで、共通教材の記録を各年度のルートに引き継ぎます。

## 起動と検証

`.nvmrc` のNode.jsを使います。基準教材は5ページ、演習は基本・応用の10問です。基準教材に加え、導線確認用の試作教材が3ページあります。教材本文は `src/content/lessons/<lessonId>.mdx` に置きます。静的な配布先は `dist/` です。

```sh
npm ci
npm run ci
npm run preview
```

試作サイトで検索を確認する場合はビルド後のプレビューを使います。`npm run ci` は設計データ、型、静的ビルド、内部リンクと年度別導線を検証します。受験年度のルート内では検索結果にもその年度を適用します。

設計データだけを確認する場合は、依存の導入前でも次を実行できます。

```sh
node scripts/validate-design.mjs
```
