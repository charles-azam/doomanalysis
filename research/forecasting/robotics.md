# How close are robots to doing a full shift on their own?

Research draft · 13 December 2026

This early exercise predates the [interactive robotics page](https://doomanalysis.com/technologies/robotics/).
The fleet examples below test arithmetic under hypothetical growth rates.

Robots have handled parts on working production lines. The missing figure is how often a
person has to intervene when the task, object or surroundings change.

## What has actually worked?

| Test | Result | What we still need |
|---|---|---|
| [DeepMind's RT-2 evaluation](https://deepmind.google/blog/rt-2-new-model-translates-vision-and-language-into-action/) | On unfamiliar scenarios, success rose from 32% with RT-1 to 62% with RT-2. | How well the same skills transfer to a different machine and workplace |
| [Google DeepMind and Mercedes-Benz](https://deepmind.google/blog/gemini-robotics-2-5-accelerates-real-world-physical-intelligence/) | Google reports 96% success picking and packing automotive parts in a pilot. | How often the robot recovered by itself, the number of trials and the cost per accepted part |
| [BMW's Spartanburg pilot](https://www.bmwgroup.com/en/news/general/2026/humanoid-robot-in-leipzig.html) | BMW reports over 90,000 components moved in about 1,250 operating hours by Figure 02. | Hours of supervision, downtime and comparable costs for a fixed industrial arm |

These are different tests. The percentages cannot be read as a single progress curve. At BMW
the totals imply roughly 72 components per operating hour. They do not tell us how many hours
of human work were saved.

## What does a language model contribute?

- **Understanding a request.** A model trained on words and images can relate an instruction
  to unfamiliar objects. RT-2 combined web training with demonstrations of robot actions.
- **Executing it.** A vision-language-action model learns how to turn what the robot sees and
  what it was asked into physical actions. In the Mercedes pilot one model tracked the job
  while another controlled the arms and hands.
- **Improving the next model.** DeepMind describes using a general model to generate
  simulated practice scenes and help diagnose failures. To measure the gain, compare real
  demonstrations and engineering hours needed to reach the same reliability on a new task.
- **Improving the machine.** Test whether AI-assisted design reduces component cost, energy
  per completed task, testing time or failures in service. Keep any gain hypothetical until
  comparable machines have been tested.

## How much does reliability matter?

Suppose a robot attempts 1,000 tasks and each unsuccessful attempt needs five minutes of
human help. This staffing calculation is hypothetical. The Mercedes pilot did not measure it.

| Success without help | Expected interventions | Human time |
|---|---:|---:|
| 96% | 40 | 3 h 20 min |
| 99% | 10 | 50 min |
| 99.9% | 1 | 5 min |

The distinction between retrying a task and calling a person can change how many machines
one worker can support. Track simultaneous failures as well as average time.

## What would a billion humanoids by 2050 require?

[Omdia](https://omdia.tech.informa.com/blogs/2026/dec/humanoid-robots--sensing-and-dexterity-as-key-enablers-of-commercial-scale)
estimates about 15,000 humanoid shipments in 2025. Assume every shipment enters service,
each machine lasts ten years, and shipments grow at a constant annual rate. Sum the ten
shipment years 2041–2050 for the end-2050 fleet. Each year's shipments equal 15,000 times
one plus the growth rate raised to the number of years since 2025.

| Annual growth assumption | In service at end of 2050 |
|---|---:|
| 20% | 7.2 million |
| 30% | 42.5 million |
| 40% | 228 million |
| 50% | 1.12 billion |

Reaching one billion requires about 49.3% yearly growth and 336 million units shipped in
2050 alone under these assumptions. For scale, the [2025 motor vehicle production table](https://en.wikipedia.org/w/index.php?oldid=1389033303)
lists about 96 million vehicles. This compares unit counts only. Cars and robots have
different parts, costs and assembly requirements.

The next check is how many machines customers could use profitably. Compare the cost per
accepted task with human work, specialized machinery and redesigning the workplace. Count
the remaining human work, including repairs. A billion shipments tell us little about these
outcomes by themselves.

**Follow the dependency** · [Could robots speed up fusion deployment?](fusion.md) ·
[What happens to displaced workers?](history.md#second-study--what-happens-to-workers-after-automation)
