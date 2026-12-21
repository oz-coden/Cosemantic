# Cosemantic Grain

[日本語の矛盾チェック](https://github.oz-coden.com/Cosemantic/grain/) で初代と後期版を切り替え、同じ二文を比較できます。入力内容はブラウザ内だけで処理します。ローカルで使用する場合はリポジトリ直下から python3 -m http.server 8080 --bind 127.0.0.1 を実行し、http://127.0.0.1:8080/grain/ を開いてください。

|ファイル|非圧縮サイズ|API|
|---|---:|---|
|Prism/Cosemantic-Grain.mjs|47,824 B|decide(p,h)|
|Strata/Cosemantic-GrainStrata.mjs|628,907 B|createStrata().analyze(p,h)|

両モデルは研究時の単体モジュールそのものです。前提文と確認文の順序に注意してください。初代の binary と後期の reference は参考二択です。1 は矛盾、0 は矛盾を検出せず、null は未判定。後期の decision が null なら自動確定は保留です。無警告でも意味の保存や文章の正しさは保証されません。ブラウザ版は各欄を512 UTF-16単位に制限します。

文字の重なりは空白を除くUnicodeコードポイントの出現頻度から求めたDice係数です。語順を入れ替えても100%となる場合があります。モデルの確信度は未校正のため表示しません。

Node.js 24 でこのディレクトリから node compare.mjs を実行すると、sample.jsonl の5例を再現できます。開発中に見た例を含むため精度評価には使えません。

## 出典と利用条件

各モデルに埋め込まれた派生パラメータと対応表は [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) で共有します。変換には正規化、特徴抽出、教師あり学習、蒸留、木の分岐の共有、固定小数点化を含みます。原データは同梱していません。以下の出典記録には関連実験と評価専用データへの言及も含まれます。各資料には各提供元の条件が適用されます。

- 初代 Grain　[Prism](Prism/SOURCES.md) / [蒸留](Prism/distill/SOURCES.md) / [FoNLI](Prism/FoNLI-LICENSE.txt)
- GrainStrata　[Strata](Strata/SOURCES.md) / [蒸留](Strata/distill/SOURCES.md) / [FoNLI](Strata/FoNLI-LICENSE.txt)
