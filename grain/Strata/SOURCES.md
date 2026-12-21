# GrainStrata の出典と帰属

このモデルとその学習・評価に使った先行モデルの出典を示す。評価に使ったデータには規則設計や後続モデルの学習にも参照した例がある。各資料の利用条件は個別に適用される。

Derived parameters and associations, including embedded copies, are shared under CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/ . Changes include normalization, pooling, feature extraction, supervised fitting, routing and quantization.

## 学習と評価の資料

- Bowman et al. (2015), SNLI, CC BY-SA 4.0. https://nlp.stanford.edu/projects/snli/ · CSV mirror https://github.com/felipessalvatore/NLI_datasets
- Glockner, Shwartz & Goldberg (2018), Breaking NLI, evaluation only. https://aclanthology.org/P18-2103/ · https://github.com/BIU-NLP/Breaking_NLI
- JGLUE JSTS / JNLI v1.1. Yahoo Japan Corporation and Kawahara Lab, Waseda University. Kurihara, Kawahara & Shibata (2022). https://github.com/yahoojapan/JGLUE/tree/v1.1.0
- JSICK, Yanaka & Mineshima (2022). https://doi.org/10.1162/tacl_a_00518 · https://github.com/verypluming/JSICK · CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ . English SICK, Marelli et al. (2014).
- 吉田朝飛・加藤芳秀・小川泰弘・松原茂樹 (2025)「否定理解能力を評価するための日本語言語推論データセットJNLI-Neg」情報処理学会論文誌66(12), 1853–1860. https://github.com/asahi-y/JNLI-Neg (CC BY-SA 4.0)
- Sugimoto, Onoe & Yanaka (2023). Jamp: Controlled Japanese Temporal Inference Dataset for Evaluating Generalization Capacity of Language Models. https://aclanthology.org/2023.acl-srw.8/ · https://github.com/tomo-vv/temporalNLI_dataset (CC BY-SA 4.0)
- Evaluation only: Mikami, Matsuoka & Yanaka (2025) https://github.com/ynklab/comparativeNLI_dataset · JSeM v1.0 https://github.com/DaisukeBekki/JSeM

MultiNLI、MPE、CommitmentBank、SNLI の英語評価には [NLI_datasets](https://github.com/felipessalvatore/NLI_datasets) を使用した。[MultiNLI の論文](https://aclanthology.org/N18-1101/)も参照。

追加検査は Yanaka & Mineshima (2022) の [JSICK-stress](https://github.com/verypluming/JSICK) と SNLI を使用。既存評価には Mikami & Yanaka (2026) の [FoNLI](https://github.com/ynklab/FoNLI)、Kalouli et al. (2023) の [Curing the SICK](https://aclanthology.org/2023.cl-1.5/) に収録された SICK 原ラベルを含む。 [FoNLI の利用条件](FoNLI-LICENSE.txt)

- Hitomi Yanaka and Koji Mineshima (2021). Assessing the Generalization Capacity of Pre-trained Language Models through Japanese Adversarial Natural Language Inference. https://aclanthology.org/2021.blackboxnlp-1.26/ ・ https://github.com/verypluming/JaNLI の janli.tsv （CC BY-SA 4.0）。test 中の entailment から既出文を含む例を除外し、誤警報の評価に使用。
- Swarnadeep Saha, Yixin Nie and Mohit Bansal (2020). ConjNLI: Natural Language Inference over Conjunctive Sentences. https://aclanthology.org/2020.emnlp-main.661/ ・ https://github.com/swarnaHub/ConjNLI の data/NLI/conj_dev.tsv 。開発用分割を矛盾対その他の二択で評価。

情景描写用の追加予測器は既存の前処理済みデータの train 区分から JNLI 16,134件、JSICK 3,849件、JNLI-Neg 2,765件を使用。正規化した表記、否定の有無や位置、文字の共通部分や長さなどの比較特徴から勾配ブースティングを学習した。

## 蒸留と再符号化

[蒸留モデルの出典](distill/SOURCES.md) に基づく Student の二択分類器を用いた。決定木の分岐条件を共有し、葉の値を固定小数点に変換して埋め込んだ。

## 設計上の参考文献

- Shazeer et al. (2017). Outrageously Large Neural Networks: The Sparsely-Gated Mixture-of-Experts Layer. https://arxiv.org/abs/1701.06538
- [Stanford Encyclopedia of Philosophy, Zermelo-Fraenkel Set Theory](https://plato.stanford.edu/entries/set-theory/ZF.html)　外延性と公理系
- [Stanford Encyclopedia of Philosophy, The Axiom of Choice](https://plato.stanford.edu/entries/axiom-choice/)　選択関数と極大原理
- [OpenDSA, Math Background](https://opendsa-server.cs.vt.edu/ODSA/Books/DSAF23notes/html/Math.html)　同値関係と順序
- [W3C, OWL 2 Web Ontology Language Primer, Second Edition](https://www.w3.org/TR/owl2-primer/)　関係に応じて性質を明記する例。OWL の完全な実装やその互換性は想定しない。
- [Buneman, Khanna and Tan, Why and Where: A Characterization of Data Provenance](https://www.pure.ed.ac.uk/ws/files/16509989/Why_and_Where_A_Characterization_of_Data_Provenance.pdf)　5.2節の極小な証拠集合。
- Lean Language Reference [Tactic Proofs](https://lean-lang.org/doc/reference/latest/Tactic-Proofs/) および [Elaboration and Compilation](https://lean-lang.org/doc/reference/latest/Elaboration-and-Compilation/)
- Bowman, Angeli, Potts & Manning (2015). [A large annotated corpus for learning natural language inference](https://aclanthology.org/D15-1075/)
- Dietterich & Bakiri (1995). [Solving Multiclass Learning Problems via Error-Correcting Output Codes](https://arxiv.org/abs/cs/9501101)
- Yanaka et al. (2019). [Can Neural Networks Understand Monotonicity Reasoning?](https://aclanthology.org/W19-4804/)
