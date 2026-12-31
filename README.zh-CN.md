# Heuristic Learning Index（启发式学习索引）

**[everloom-129.github.io/heuristic-learning-index](https://everloom-129.github.io/heuristic-learning-index/)** · [English](README.md)

启发式学习（Heuristic Learning）让编程智能体写程序、运行、看失败、再改代码。最后得到的程序里没有神经网络。这个想法由翁家翌（Jiayi Weng）在 [Learning Beyond Gradients](https://trinkle23897.github.io/learning-beyond-gradients/) 中提出，后续文章 [Beating Neural Nets with Code](https://trinkle23897.github.io/beating-neural-nets/) 用这种程序在 ImageNet 上超过了 AlexNet。

这里收集已公开的结果。每条都有程序的成绩、同一出处给出的神经网络基线和原始链接。代码输给网络的结果同样收录。

## 三条赛道

- [**灵巧手**](https://everloom-129.github.io/heuristic-learning-index/hands/?lang=zh)：让笔落到机械手上，看程序里的哪些字符在驱动手指。回放由我们在 MuJoCo 中运行翁家翌的 365 字节程序录得，取他测试集的前 12 个种子。
- [**Solved JEPA**](https://everloom-129.github.io/heuristic-learning-index/jepa/?lang=zh)：凭眼力摆字母，和 1,593 字节的程序比准头。位姿和相机画面由 [YQ](https://github.com/jiayaoqijia/jepa-rgb) 录制（MIT）。
- [**行走**](https://everloom-129.github.io/heuristic-learning-index/locomotion/?lang=zh)：写一条走路规则，推它，或让它自己学。这是本站自己写的玩具，不是榜单条目。

## 提交结果

填写[表单](https://github.com/Everloom-129/heuristic-learning-index/issues/new?template=new-result.yml)，或者提一个 PR，在 [`data/results.json`](data/results.json) 里加一个对象。字段说明见 [README.md](README.md#data-format)。提交前运行 `python3 scripts/validate.py`，合并后网站会自动更新。

收录条件：

1. 做预测的程序里没有神经网络。
2. 程序由 AI 智能体编写，或根据运行反馈修改过。
3. 出处写明 heuristic learning，或基于翁家翌的文章。
4. 每个数字都能在给出的链接里找到。

请列出原文中最强的神经网络基线，哪怕它赢了。

## 说明

- 相对得分 = 程序成绩 ÷ 最强神经网络基线（指标越低越好时反过来算）。对弈类任务以 50% 胜率为基线。
- `official` 指翁家翌本人的结果，其余都是 `third-party`。
- 数字抄自原文，本项目没有重新运行。
- 本项目独立维护，与所列作者没有隶属关系。

代码采用 MIT 许可证，数据采用 CC BY 4.0。
