# Personal and family to-do lists

## What a family member can do

Open **Planner → Tasks** on a phone, sign in as a family member, and tap **New list**. Enter a name and choose **Personal · Only me** (default) or **Family · Everyone in this household**. Show both groups on the Tasks screen, with an open-item count beside each list.

For example, create a personal “Weekend errands” list and add “Pick up parcel.” Later, choose **Share with family**. The confirmation names the list and says that everyone in the household will be able to see and edit all its items, including completed ones. Sharing updates the existing list in place. Another family member can open it on their phone, check off the parcel, or open **Completed** and uncheck it. Everyone sees the same completion state.

## Research informing the design

- Apple Reminders lets people share an existing list. Participants can add, edit, and complete items, and everyone sees the changes. Adopt that collaboration model using the household already configured in Planner. [Apple Reminders guide](https://support.apple.com/en-gb/guide/iphone/iph2a8f9121e/27/ios/27)
- Microsoft To Do lets users reopen a completed task through an accessible control. Keep completed items reachable on the phone and give every checkbox an accessible item name and checked state. [Microsoft To Do accessibility guide](https://support.microsoft.com/en-us/accessibility/todo/use-a-screen-reader-to-work-with-tasks-in-to-do)

## Delivery plan

| Order | Work | Acceptance check |
| --- | --- | --- |
| 1. Member sign-in | Planner currently unlocks with a household code and lets the editor choose “Using Planner as.” Add a member-bound mobile session, for example through a household-admin-issued, single-use enrollment link. Resolve the member on the server for every list read and write. Keep household-code access limited to shared data. | On the same phone, sign out as one member and sign in as another. The first member’s private list, item titles and counts disappear. Direct requests for that list are denied. |
| 2. Lists and existing tasks | Store a stable list ID, household, owner, name and visibility. Associate tasks with a list. On upgrade, place existing tasks in a **Family tasks** list once, preserving IDs, assignees, trip links, dates, recurrence, history and display preferences. Leave the existing Shopping workflow in place. | Upgrading twice produces one family list and no duplicate tasks. Existing trip views and display selections still work. New personal tasks stay out of shared trip and display responses. |
| 3. Create and share | Add the grouped list screen, new-list form, item entry and owner-only sharing action. Family members can add and edit items in a family list. Enforce visibility in both the local API and deployed Worker, including planner snapshots and display feeds. | A list created as Family appears for a second member. A personal list appears only after its owner confirms sharing. Item IDs, ordering and completion state survive sharing. |
| 4. Check and uncheck on mobile | Put a checkbox beside each item. Keep open items first and completed items in an expandable section. Save the requested checked state so a repeated request is safe. Show saving feedback and restore the last confirmed state with a retry action if saving fails. Refresh other phones through Planner’s existing sync. | On two phones, check an item on one, see it under Completed on the other, then uncheck it there. Reload both phones and verify the item is open. Repeat with a failed save and a retried request. |

**Recurring tasks need an explicit undo rule.** Planner already advances the due date when an occurrence is completed. Record completion against that occurrence. Reopening the most recent occurrence should restore its due date and reconcile the generated next occurrence. Test duplicate completion requests and a stale phone trying to undo after a later occurrence has been completed. Show the current state for review when the undo would overwrite later work.

**Release scope.** Start with named to-do lists, whole-household sharing and reversible completion in the mobile web Planner. Treat assignment and visibility independently. Assigning a family task to one person keeps it visible to the family. Family sharing gives access in Planner, while showing a task on a paired display remains an explicit display choice. Later candidates include list archiving, stopping sharing and a family-list display widget.
