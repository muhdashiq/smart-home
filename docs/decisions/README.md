# Recording a trade-off

Give each material trade-off its own Markdown file. Use an existing ticket ID or a unique feature slug as the work ID. In that work item, allocate the next unused two-digit number, starting at 01. For example, the first decision for work item `APP-42` is `TO-APP-42-01.md`. The main session checks that the ID is unused before it creates the file. Keep the ID stable if the decision changes and link a replacement record if it is superseded.

Include the following information. A few sentences are usually enough.

| Field | What to record |
| --- | --- |
| ID and title | The filename ID and a short description of the choice. |
| Status, owner and date | Proposed, accepted or superseded, who owns the decision, and the date. |
| Context | The requirement IDs, constraints and reason a decision was needed. |
| Options | The credible alternatives and the consequence of each. |
| Decision | The selected approach, why it was chosen, and any remaining disagreement. For a pending critical choice, identify who can resolve it. |
| Impact and revisit condition | The cost or limitation accepted and what evidence or event would warrant a change. |

Link the record from the feature brief, implementation plan or review that depends on it. See [the design-round decision](TO-agent-workflow-01.md) for a worked example.
