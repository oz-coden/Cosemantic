# Cosemantic

[Grain の日本語デモ](https://github.oz-coden.com/Cosemantic/grain/) · [開発の系譜](research/Cosemantic-History.md) · [研究報告](research/Cosemantic-Research-Note.md) · [追試手順](research/README.md) · [初代 Grain の規則を外す実験](research/ablation/)

Grain は日本語二文の矛盾を調べる研究版です。初代と GrainStrata の比較、自由入力、例文に対応しています。端末内で処理し、入力を保存・送信しません。数値は文字の重なりです。モデルの出典と配布条件は [Grain の資料](grain/README.md) を参照してください。

## 初期版の条件比較

**Different words. Same meaning?**

変更前後の表現が同じ条件を表すかを比較する、日英対応の実験用ライブラリです。日本語同士、英語同士、日英どちらの順でも比較できます。現段階では限定した文型を規則で判定します。

| 変更前 | 変更後 | 判定と根拠 |
|---|---|---|
| 申請は任意です。 | Applying is optional. | 同義。どちらも任意 |
| You must apply. | 申請は禁止です。 | 変更。義務から禁止へ |
| 100人以下 | Fewer than 101 people | 同義。人数は整数 |
| 100以下 | Less than 101 | 保留。実数なら100.5が反例 |
| 1分以内 | Less than 60 seconds | 変更。60秒を含むかが異なる |
| 申請は原則必須です。 | You must apply. | 保留。例外の範囲を判定できない |

## 試す

リポジトリ直下で次のコマンドを実行し、[ローカルデモ](http://127.0.0.1:8080/) を開きます。外部APIや追加パッケージは不要です。入力文を保存・送信する処理はありません。

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Node.js 24 でのテストと利用例です。

```sh
node --test core.test.mjs
```

```js
import { compare } from './core.mjs'

const result = compare('100以下', 'Less than 101', { domain: 'real' })
// result.verdict === 'changed'
// result.witness === 100.5
```

## 対応範囲

- 数値条件は半角数字1〜9桁、単位なし・人数・秒・分。日本語は以上、以下、以内、未満、超。英語は at least、at most、no more than、less than、fewer than、more than に対応します。
- 単位なしの domain は auto、integer、real のいずれかです。auto は整数と実数で結論が分かれた場合に保留します。人数は非負整数、時間は秒に換算した非負実数です。
- 申請の任意・必須・禁止は [対応表](core.mjs) にある定型文だけを扱います。同じ対象・制度を指す前提です。
- 空でない完全一致は表記の一致として扱います。異なる自由文、条件の連結、例外、複雑な否定は原則として判定を保留します。

[設計と評価計画](DESIGN.md) ｜ [回帰テスト](core.test.mjs)
