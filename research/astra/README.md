# Human extinction pilot

This unpublished experiment stays outside the atlas. [question.json](question.json) freezes the question, dates, conditions and evidence. The separate answer records its SHA-256 digest. The pilot forecaster selected the packet and saw the archive in the project instructions. Exclude this run from a blind series.

**Replication.** Before collecting answers, record the run count, model version, settings available to the operator and treatment of failed runs. Give each fresh session only the exact bytes of `question.json`, with no project context, prior answers or browsing. Keep every raw reply and failure under a new ID. Reveal them together after the last run. This tests repeatability under a fixed prompt. The model shares training and assumptions across runs.

**Display.** If later published, lead with “Human extinction by 2100 · Subjective model estimate · Calibration unknown”. Put the issue date, exact question and one-survivor rule beside the number. Link each judgment to its evidence and show every run. Label the spread as variation between replies. It cannot establish a confidence interval or accuracy. Leave an unverifiable outcome unresolved.

**Audit.** After unblinding, run `node --experimental-strip-types research/astra/check.ts` from the repository root. The check uses the repository’s pinned Wikipedia reader, which fetches absent revisions into its usual local cache. Compare the other entries with the linked release or report section. The dates on the Wikipedia entries are revision dates. Excerpts are unchanged from the reader’s plain text.

## Release record

On 12 December 2026 the coordinator explicitly selected model gpt-6.3-astra with high reasoning effort and no forked conversation for each of the three tasks. All three respondents reported exposure to project instructions with prior model judgments for a broader endpoint. All three reported seeing no other answer to this packet. The sessions were separate and shared context, so this is not a blind replication. A could not independently verify its model designation. Model attribution comes from the launch parameters. The original replies in A.json, B.json and C.json are unchanged. Their median is a descriptive summary of three subjective judgments. See the [issued experiment](https://doomanalysis.com/p-doom/) and [machine-readable record](https://doomanalysis.com/astra.json).
