# Product development workflow

When the user supplies a new or changed product requirement, the main Codex session coordinates the named subagents below. Start with `PRODUCT_MANAGER` even when the user gives a detailed specification. Follow the scope of the request. A request for a proposal ends with a proposal. A request to build continues through implementation and verification. For follow-ups, resume at the affected stage and reuse approved work.

These routing instructions apply to the main session. A specialist carries out its assigned stage and returns its findings to the main session. The main session dispatches the next role. Use the exact role names in `.codex/agents/`. If the client cannot load a role, surface the missing role and distinguish any work completed directly from an independent review.

## 1. Refine the requirement

Give `PRODUCT_MANAGER` the original request, repository context, known constraints and relevant earlier decisions. Ask for the user problem, intended outcome, a prioritized list of requirements with stable IDs such as `R1`, observable acceptance criteria, assumptions and sources for best-practice recommendations. Preserve explicit user constraints. Surface any decision that needs the user's judgment.

For implementation work, keep one short working brief in the project's existing feature document or in `docs/features/<work-id>.md`. Use one work ID across the brief, plan, test results and trade-offs. The main session owns this file. Keep it current as decisions change. For a discussion or read-only review, pass handoffs in the conversation.

## 2. Agree on the design

Send the brief to `SENIOR_PRODUCT_DESIGNER`. Ask for the user journey and a proposal mapped to the requirement IDs. For a visual change, include components, interaction states, colour, typography and accessibility. For API, CLI or background changes, describe the caller or operator experience and observable behavior. Send the proposal to `PRODUCT_MANAGER` to assess against the original goal and acceptance criteria.

Count one designer proposal plus one PM review as one round. The initial proposal is round 1. Record the round, both positions and the exact changes requested. Stop as soon as the designer recommends the current proposal and the PM accepts it. Otherwise return the PM's specific feedback to the designer, up to three rounds in total.

After round 3, the PM selects a reversible option for any unresolved noncritical point that stays within the user's requirements. Record the disagreement and rationale under a trade-off ID. Identify the result as a PM decision. If a critical issue remains, hold the affected work, present the user with the options, consequences and recommendation, and continue independent work where possible. A critical issue is one that would break a mandatory acceptance criterion, expose private data, lose user data, or require a consequential decision beyond the team's authority. Raise it sooner if only the user can resolve it.

## 3. Plan and implement

Give `PRINCIPAL_ENGINEER` the approved requirements, design, decision IDs and relevant code paths. Request a plan covering the actual load and extension needs, integration contracts, dependencies, testing and documentation. Add migration, rollout and recovery details where the change needs them. Each development task should name its requirements, owned files or modules, dependencies and verification steps.

Send ready tasks to one or more `DEVELOPER` instances. Run independent tasks in parallel with distinct write ownership. Sequence tasks that share a file or depend on an unsettled contract. Assign a single owner for integration and for each shared documentation change. Collect changed paths, test evidence and deviations. Integrate the work and identify the revision or working-tree state under review.

## 4. Review the integrated change

Give each reviewer the same integrated state, the original request and the acceptance criteria. Dispatch the following checks in parallel when capacity allows. If slots are limited, run the remaining reviews in batches. Keep the code stable during review and isolate test data when reviewers exercise the same journey.

| Role | Evidence to return |
| --- | --- |
| `PRINCIPAL_ENGINEER` | Requirement and design coverage, integration behavior, architecture risks and specific corrections. |
| `CODE_REVIEWER` | Independent diff review, actionable defects with locations and impact, and relevant test gaps. |
| `SENIOR_USER_QA` | User journeys actually exercised, expected and observed results by requirement, and whether the updated documentation matches the product. |
| `PRODUCT_MANAGER` | Acceptance decision by requirement after exercising the primary user journey when available, including evidence, gaps and impact on the original goal. |

Consolidate duplicate findings and return actionable changes to the owning developer. After fixes, rerun affected tests and obtain fresh verdicts from affected reviewers on the revised state. Cross-cutting fixes also need an integration recheck. Report unverified criteria with the reason. Close the work when mandatory criteria pass, blocking findings are resolved, and affected documentation has been checked. When a dependency prevents verification, report exactly what is complete and what is blocked.

## Trade-off records

Whenever choosing between credible options changes user experience, scope, architecture, cost, delivery or maintainability, document the options and the decision. Use the project's existing decision-record convention if available. Otherwise create `docs/decisions/TO-<work-id>-NN.md`, using the guidance in `docs/decisions/README.md`. The main session allocates IDs and writes the records so parallel agents can contribute without racing. Link each record from the relevant requirement or review finding. In the final handoff, include the delivered outcome, verification evidence, open items and decision IDs.
