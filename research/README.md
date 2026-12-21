# Cosemantic 研究用資料 1.0

[開発の系譜](Cosemantic-History.md) ・ [研究報告](Cosemantic-Research-Note.md) ・ [Grain](../grain/README.md)

[Cosemantic-Research-Note.md](Cosemantic-Research-Note.md) の追試用。日本語の限られた文型について、解釈の候補ごとに根拠を比較する。公開中の初期版とは別の実験実装。外部コーパス、学習済み重みは研究用ディレクトリに含まれない。以下は展開したディレクトリで実行する。出力ファイルは再実行で上書きされる。

## 標準経路

Python 3.12、UTF-8、標準ライブラリ。最初の3コマンドは外部入力不要。検査には assert を使うので最適化は無効にする。

```sh
python -S check.py
python -S properties.py
python -S smoke.py
echo '{"task":"B","a":"今日、妹は兄に赤い鍵を渡した。","b":"妹は兄に鍵を渡した。"}' | python -S run.py
echo '{"task":"A","text":"正門と裏門がある。それは開いている。裏門は閉まっている。"}' | python -S run.py
```

cases/ の consistency と equivalence は開発用、challenge は旧追加、fresh は後発。correct は確定正答、required_hold は妥当な保留、missed は確定可能な入力への保留、overclaim は保留対象への断定、wrong は反対判定。0件の分類は表示しない。期待値は順に74、2、4、0、0。区間は729組。解釈器の入出力は run.analyze、状態の照合は core.py、根拠管理は knowledge.py、照応候補の展開は discourse.py を参照。

## 外部データを使う確認

報告末尾の JGLUE v1.1.0 の valid-v1.1.json を jn.jsonl として置く。check.py は検証分割上の固定閾値を再集計する。訓練分割からの閾値選択は含まない。coverage.py は指定版のファイルハッシュを照合する。

```sh
python -S check.py jn.jsonl
python -S coverage.py jn.jsonl
```

期待値は2,434行、逆順統合1,358組、ID特徴一致2,434行、TP/FN/FP/TN が358/376/139/1561。比較は全保留。

## 任意の学習実験

PyTorch CPU を使用。neural.py 内の語彙から合成した文のみで各7周学習する。first.pt、frames.pt、clean.pt と net_eval.json が上書きされるため別コピーで実行する。記録値は net_eval.json の accepted_correct。--net は clean.pt を使用する。環境によって学習結果は変動し得る。

```sh
python neural.py base
python neural.py
python neural.py clean
python net_eval.py
```

## 任意の転用実験

報告末尾の日本語PAWS-X test-00000-of-00001.parquet を paws.parquet とし、モデルの設定・語彙・トークナイザー・model.safetensors を bertjp/ に置く。必要な依存は pyarrow、NumPy、SciPy、GiNZA 5.3.1、ja-ginza 5.3.0、spaCy 3.8.21、torch 2.16.0+cpu、transformers 4.57.3、fugashi、unidic-lite。外部入力は各提供元の条件に従う。再現用コピーで実行し、生成した private.json など外部データを含む作業ディレクトリは配布しない。

```sh
cd transfer
python prepare.py ../jn.jsonl ../paws.parquet
sha256sum -c sources.sha
python simple.py
python infer.py ../bertjp
python assess.py
python fallback.py
```

記録値は [transfer.json](transfer.json)。ci95 はAUCと対照との差についてそれぞれ下限・上限を収録。raw_similarity は文字、原形、係り受けの順で方向反転前。fallback.py の添字は公開した問題の順序に依存する。AU、BU は採点対象外。旧世代の重みや推論経路はこのリポジトリの対象外。
