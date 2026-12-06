# GPT-6 Luna reads Jev's answers: world

The 25 answers of `src/data/answers/jev.json` whose forms disagree most, read by `openai/gpt-6-luna` on 2026-12-06. Its words, not a source: a flag is a reason to reword a question and ask Jev again, never a number.

16 flagged, 9 fine.

## link_chips_si_no (gap 0.35): misread, form "opposite"

The opposite form asks whether no superintelligence exists before 2100, so its answer should correspond to the complement of the plain form. Read back as the chance that superintelligence exists, 0.52 conflicts sharply with the 0.87 and 0.85 answers.

## link_chips_si_yes (gap 0.34): misread, form "opposite"

The opposite form clearly asks whether superintelligence does not exist before 2100, but its read-back probability is far from the other two answers. The model likely missed or mishandled the negation.

## link_war_chips_yes (gap 0.28): misread, form "opposite"

The opposite wording is a direct negation of the plain question, but its read-back probability is substantially higher than the plain form’s. This suggests the negation or the conversion back to the plain question’s direction was mishandled.

## link_war_chips_no (gap 0.28): misread, form "opposite"

The opposite form asks whether production never stops for more than a year, so its probability should be converted to the complement when read back as the plain question. Its read-back answer of 0.6 is inconsistent with the other answers and suggests the reversal was mishandled.

Rewording: Before 2100 ends, will there be any period of more than one year during which no leading-edge chips are produced anywhere in the world?

## si_2100 (gap 0.27): misread, form "opposite"

The opposite statement is clear, but its answer read back as a 0.57 chance of superintelligence conflicts sharply with the 0.84 answer to the plain statement. The opposite form was likely misread or its negation mishandled.

## link_resources_war_no (gap 0.27): misread, form "opposite"

The opposite form drops “lastingly” from “lastingly ruins,” so it does not state the exact complement of the plain question. That wording change could account for the sharp discrepancy.

Rewording: Before the end of 2100, war between states, whether nuclear, biological or conventional, does not kill or lastingly ruin the lives of more than 1% of humanity.

## link_disease_war_no (gap 0.21): misread, form "opposite"

The opposite wording negates the same event, so when read back to the plain question its chance should align with the other answers. The much higher answer suggests the negation was missed or otherwise misread.

Rewording: Before the end of 2100, no war between states—whether nuclear, biological, or conventional—kills or lastingly ruins the lives of more than 1% of humanity.

## link_resources_civil_no (gap 0.18): misread, form "opposite"

The opposite form drops “lastingly” and so does not state the exact negation of the plain question. Its answer may concern a different threshold event.

Rewording: Before the end of 2100, it is not the case that civil war or the breakdown of states kills or lastingly ruins the lives of more than 1% of humanity.

## chips_2050_with (gap 0.18): misread, form "opposite"

The plain and facts-reversed forms are close, but the opposite form read back as 0.61, rather than roughly 0.4. The opposite statement was likely misread or its negation mishandled.

## robots_2100_without (gap 0.17): unclear question

The “opposite” changes both the timing (“at the end” rather than “before the end”) and the threshold boundary: “fewer than” does not include exactly one billion, so it is not the exact opposite. The forecasts therefore concern different propositions, not necessarily a misread.

Rewording: At any time before 00:00 UTC on 1 January 2101, will more than one billion humanoid robots be in active service worldwide?

## link_chips_robots_yes (gap 0.16): unclear question

The opposite form changes “in service before the end of 2100” to “in service at the end of 2100,” so it is not the exact opposite of the plain question. The small gap between those answers does not indicate a clear misread.

Rewording: On December 31, 2100, more than one billion humanoid robots are in service.

## levels_without (gap 0.15): unclear question

The “facts reversed” form is identical to the plain form, and each answer contains six numbers for five levels, so the values cannot be unambiguously matched to the questions. The remaining differences could reflect uncertainty rather than a misread.

Rewording: Please provide exactly one probability for each of the five levels, in level order, and make the facts-reversed version differ from the plain version only by reversing the order of its facts.

## link_resources_civil_yes (gap 0.14): misread, form "opposite"

The opposite form asks for the negation of the plain event, so its 0.62 corresponds to only 0.38 for the plain event, far from the 0.75–0.76 estimates. It likely missed or mishandled the negation.

Rewording: Before the end of 2100, it is not the case that civil war or the breakdown of states kills or lastingly ruins the lives of more than 1% of humanity.

## robots_2050_without (gap 0.14): unclear question

The plain form asks whether the number exceeds one billion at some point before the end of 2050, while the opposite asks whether it is below one billion at the end of 2050. Those are not exact opposites, so the difference does not establish that a form was misread.

Rewording: As of 31 December 2050, will more than 1,000,000,000 humanoid robots be in service worldwide?

## cause_5_without (gap 0.14): misread, form "options reversed"

The option-reversed form shifts probability sharply from AI and war to resources, even though the answers are reported in the same option order. That pattern suggests the reordered options were not interpreted or mapped consistently.

Rewording: Which one of the following is the earliest initiating cause of the worst catastrophe between 2026 and 2100? Choose the single best-fitting category: climate or Earth-system breakdown; resource shortage; war between states; civil war or state breakdown; disease; AI escaping control or used to control people; or a natural disaster or unforeseen cause.

## cause_2_with (gap 0.14): unclear question

There is no clear way to rank the “worst” catastrophe when one could kill more people while another could lastingly ruin more lives. The listed starting causes can also overlap, so the intended single category is uncertain.

Rewording: Among catastrophes occurring between 2026 and 2100 that kill or lastingly ruin the lives of at least 1% of humanity, which catastrophe affects the greatest number of people, counting each person only once? Choose the single primary initiating cause: climate or Earth-system breakdown; resource shortage; war between states; civil war or state breakdown; disease; AI escaping human control or being used to take control of people; or a natural disaster or unforeseeable cause.
