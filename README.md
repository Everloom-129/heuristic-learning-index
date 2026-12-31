# Heuristic Learning Index

**[everloom-129.github.io/heuristic-learning-index](https://everloom-129.github.io/heuristic-learning-index/)** · [中文](README.zh-CN.md)

[![Three tracks: dexterous hands, solved JEPA, locomotion](assets/og.png)](https://everloom-129.github.io/heuristic-learning-index/)

In heuristic learning, a coding agent writes a program, runs it, reads the failures and edits the code. The finished program has no neural network inside. Jiayi Weng proposed the idea in [Learning Beyond Gradients](https://trinkle23897.github.io/learning-beyond-gradients/) and followed it with [Beating Neural Nets with Code](https://trinkle23897.github.io/beating-neural-nets/), where such a program passed AlexNet on ImageNet.

This index collects the published results in one place. Each entry has the program's score, the neural baselines from the same source, and a link to that source. Results where the code loses are listed too.

## Three tracks

| | Try it | What is behind it |
| --- | --- | --- |
| [**Dexterous hands**](https://everloom-129.github.io/heuristic-learning-index/hands/) | Drop a pen into a robot hand and see which characters of the program move the fingers | Joint positions we recorded in MuJoCo from Weng's 365-byte policy, first twelve seeds of his test |
| [**Solved JEPA**](https://everloom-129.github.io/heuristic-learning-index/jepa/) | Place the letters by eye and compare your aim with 1,593 bytes | Poses and camera frames [recorded by YQ](https://github.com/jiayaoqijia/jepa-rgb) (MIT) |
| [**Locomotion**](https://everloom-129.github.io/heuristic-learning-index/locomotion/) | Write a walking rule, shove it, or let it learn | A toy we wrote for this site. It is not a listed entry |

Everything else is on the [full results page](https://everloom-129.github.io/heuristic-learning-index/results/).

## Add a result

Use the [form](https://github.com/Everloom-129/heuristic-learning-index/issues/new?template=new-result.yml), or open a pull request that adds one object to [`data/results.json`](data/results.json):

```json
{
  "id": "yourname-task",
  "task": "CIFAR-10",
  "domain": "vision",
  "metric": "Test accuracy",
  "unit": "%",
  "direction": "higher",
  "score": 91.2,
  "baselines": [
    {"name": "ResNet-20", "score": 91.7, "kind": "neural"}
  ],
  "by": "Your Name",
  "origin": "third-party",
  "tie": "named",
  "date": "2027-01-02",
  "source": "https://github.com/you/your-repo",
  "evidence": "code"
}
```

Then run `python3 scripts/validate.py`. The same check runs on every pull request, and the site rebuilds after a merge.

An entry belongs here if

1. the program that makes the prediction contains no neural network,
2. an AI agent wrote or revised it using feedback from its runs,
3. its source names heuristic learning or builds on Weng's posts, and
4. every number can be found in the linked source.

List the strongest neural baseline in the source, even when it wins. Closed-form fits, decision trees, lookup tables and search are fine.

## Data format

| Field | Required | Meaning |
| --- | :---: | --- |
| `id` | yes | Unique, lowercase, with hyphens |
| `task`, `metric` | yes | What was measured |
| `domain` | yes | `vision`, `games`, `control`, `robotics`, `nlp`, `audio`, `science`, `forecasting`, `generation`, `tabular` or `reasoning` |
| `direction` | yes | `higher` or `lower` is better |
| `score` | yes | The program's result, as a number |
| `by`, `date`, `source` | yes | Author, date published (`YYYY-MM-DD`), link to the original |
| `origin` | yes | `official` for results by Jiayi Weng, `third-party` for everyone else |
| `evidence` | yes | `code` (the program is public), `paper` or `post` |
| `tie` | yes, for `third-party` | How the source is linked to heuristic learning: `named`, `cited` (builds on Weng's posts) or `endorsed` (shared by Weng as an example) |
| `track` | | `hands`, `jepa` or `locomotion`, to appear on a track page |
| `hardware`, `time` | | `true` for a real robot. Exact time of the post, for the record chart |
| `baselines` | | List of `name`, `score`, `kind` and optional `url`. `kind` is `neural`, `classical`, `engine`, `program`, `llm` or `human` |
| `unit`, `model`, `bytes`, `lines`, `size`, `cost` | | Unit, model that wrote the program, program size, money or time spent |
| `language`, `input`, `trials` | | Programming language, what the policy sees, number of test trials |
| `post`, `code` | | Links to the announcement and the code |
| `suite` | | Groups entries. Names are in [`data/suites.json`](data/suites.json) |
| `note`, `caveat` | | Test protocol, and what weakens the comparison |
| `recheck` | | `by`, `result` and `url` of a rerun by someone else |
| `aggregate` | | `true` for a summary of entries already listed. It is left out of the totals |

**Relative score.** The site divides the program's score by the strongest `neural` baseline, or the other way round when lower is better. In a match, the baseline is an even 50%. The ratio does not make tasks equally hard, so read the caveats.

Audits and critiques are in [`data/audits.json`](data/audits.json). Track texts, the real-robot table and demo links are in [`data/tracks.json`](data/tracks.json), in English and Chinese.

## Run it locally

```sh
python3 -m http.server
```

Open <http://localhost:8000>. The site is plain HTML, CSS and JavaScript with no build step.

## Credits

- [Jiayi Weng](https://trinkle23897.github.io/cv/) for the method, the original results and the open [records](https://github.com/Trinkle23897/beating-neural-nets).
- [Wenhao Chai](https://x.com/wenhaocha1), who pointed out that nobody had built this index.
- [LV-Robotics-Lab](https://github.com/LV-Robotics-Lab/awesome-heuristic-learning) and [Sonder4](https://github.com/Sonder4/Awesome-Heuristic-Learning), whose lists helped us find entries.
- [Penalty Bench](https://wenhaochai.com/blogs/penalty-bench.html) by Wenhao Chai, for the idea that a benchmark can be played.
- [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) by Mathieu Triay (OFL). The illustrations were drawn with an image model.
- Everyone who published a result. Each entry links to its author's work.

This is an independent project and is not affiliated with the authors it lists. The numbers are copied from the sources and were not rerun here.

## License

Code is under the [MIT License](LICENSE). Data is under [CC BY 4.0](data/LICENSE.md). Replay files in `data/replays` name their sources.
