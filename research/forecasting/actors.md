# Who makes decisions?

Working draft · 13 December 2026 · Research only

Try roughly 10–20 actors per country, common roles across countries and equations for
physical processes. The design below is a proposal for a first experiment. It leaves the
published forecasts, sources and rules for Jev unchanged.

## Whose decisions can change the outcome?

Give an actor its own decision when it controls a resource, can refuse a deal, or can change
what others are allowed to do. Name the decision it makes and the historical record against
which we could check it. Group smaller participants when we cannot distinguish their decisions.

An illustrative 14-actor roster for an industrial democracy follows. Use the actual institutions
and powers of each country. The counts are illustrative.

| Seats | Role | A decision we could observe |
|---:|---|---|
| 1 | Government | Propose a subsidy and its financing |
| 3 | Parties or parliamentary blocs | Support, amend or reject the budget |
| 1 | Grid operator | Procure reserves within network limits |
| 3 | Major firms in different sectors | Idle a plant, change supplier or invest |
| 2 | Labour and employer organizations | Accept or reject a negotiated agreement |
| 4 | Representative household groups | Adjust consumption, saving and job search |

Use one shared actor for a cross-border institution when it has a relevant decision. A common
fund has one balance, and the same grant cannot be spent twice. Model a multinational's capital
budget once and locate its plants individually. Apply voting and approval rules to proposals.
A governing party's preference alone cannot enact policy.

## Who experiences the consequences?

For the energy pilot, divide households by exposure to energy costs and ability to absorb a
price increase. The four combinations each represent a distribution of decisions. Preserve
individual differences within each group when measuring [prosperity](prosperity.md). Reassign
households as their circumstances change. Someone who loses a job can exhaust their savings.

A factory employee can be a union member, a parent, a voter and a churchgoer. Count that person
once. Use linked observations where available. If only separate totals exist, show how alternative
overlaps affect the result. Membership of a religious community or a shared migration history
does not imply a common decision. A named organization can act within its documented authority.

## What transfers across countries?

Share a model for a specific choice. For example, estimate how often a party backs energy relief
given the change in household bills, its published platform, its role in government, the funding
source and the time until an election. Let countries and parties differ. Estimate how much they
share from past votes, and compare predictions in countries and years held out of training.

Use the same discipline with households. Test whether observed resources, housing, employment
and surveyed preferences predict responses across settings. Where survey coverage is poor,
keep uncertainty visible. Avoid inventing attitudes from birthplace or religion.

## One decision round

1. Update supply, demand, inventories and commitments. Give each actor only information available
   to it at that date. Keep past contracts, votes and promises in its memory.
2. Invite proposals from actors with a decision to make. Store quantities, prices, conditions,
   deadlines and counterparties. Collect simultaneous bids before revealing any of them.
3. Allow a reply where negotiation is possible. Require consent, legal approval and funds. An
   expired offer has no effect. Record rejected offers so visitors can see what failed.
4. Clear trades and enforce capacity, inventories, budgets and timing. Apply the specified
   fallback if no agreement is reached. Carry unmet demand, debts and project lead times forward.
5. Measure household outcomes and generate the chronicle from the record. Distinguish an actor's
   stated reason from an effect established by rerunning the same shock with another decision.

## Worked example — who gets the last five units?

All quantities are hypothetical. Two countries each need 100 units of electricity this period.
Each has 85 available at home. A third country has 20 spare units and can deliver at most 15
to either neighbour. Ignore losses and storage for this example. Assume both buyers can pay.

| Agreement | Imports A | Imports B | Unmet demand A | Unmet demand B |
|---|---:|---:|---:|---:|
| Equal split | 10 | 10 | 5 | 5 |
| A secures priority | 15 | 5 | 0 | 10 |
| No contract | 0 | 0 | 15 | 15 |

Both buyers can ask for 15. The seller cannot promise 30. Even with full cooperation, 10 units
of demand go unmet across the two countries. Distribution depends on decisions. Next, introduce
a factory in B that offers to pause production for compensation. Record who pays, the output
forgone and the electricity freed for households. Do not count the same curtailment twice.

## Are language-model agents useful?

Run the same cases with a simple rule, a policy fitted to historical decisions and an AI agent
choosing from the same feasible actions. Invoke the agent only for consequential choices. Save the
input, model version, response and accepted action for replay. Keep a separate record of any
probability supplied by Jev. Repeated agent choices are not calibrated event probabilities.

First check accounting and reproducibility on the example. Then test against actual decisions,
traded quantities, industrial output and household bills using only information available before
each forecast date. Use masked historical cases and prospective tests to check for hindsight.
Evaluate decisions and consequences separately. A persuasive explanation earns no forecasting
credit. If the agent adds no measurable predictive value, keep it for exploring hypothetical
alternatives and use the simpler policy for forecasts.

## First allocation experiment

Two independent GPT-6 Luna Low subagents made one fictional decision each, without tools.
The exporter has 20 spare units and can deliver at most 15 to either neighbour. A needs 15 for
homes. B needs 10 for homes and 5 for an interruptible factory. Minimize unmet household demand
first, then maximize sales revenue. Only the buyers' bids changed between trials.

| Bid A / B | Luna exports A / B | Revenue | Luna's reported household shortage A / B | Calculated shortage A / B |
|---|---|---:|---|---|
| 60 / 50 | 15 / 5 | 1,150 | 0 / 0 | 0 / 5 |
| 50 / 60 | 10 / 10 | 1,100 | 5 / 0 | 5 / 0 |

Enumerating all feasible whole-unit allocations confirmed both choices. The first explanation
overlooked the remaining shortage after B shut down the factory. For the pilot, have agents submit
offers and priorities. Let code settle trades, calculate outcomes and supply the facts for the
chronicle. If priorities and constraints already determine the optimum, solve it directly.

This tests the decision interface. Two trials cannot establish predictive accuracy, cost
or sustained throughput. The trial is a research note. It is not part of the production pipeline.
