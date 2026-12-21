# Student の学習と帰属

[データセットと参考文献](../SOURCES.md)

学習には JNLI、JSICK、時間・否定に関する日本語文対と、教師モデル Measure が返した判定を用いた。文字特徴と勾配ブースティングで教師の出力を学習し、決定木を圧縮した。教師が過去に参照した評価例があるため、教師と生徒の評価データの独立性は保証しない。

Derived parameters and associations, including embedded copies, are shared under CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/ . Changes include normalization, pooling, feature extraction, supervised fitting, routing and quantization.
