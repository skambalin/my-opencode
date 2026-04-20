Presents deliverables for user approval.

**Plan/Spec/Design Review** — for non-trivial tasks, present specs, designs, or plans for user review before continue.

Present options using `question` tool:

1. "Approve and continue" — proceed with the next steps
2. "Start review" — use `review_annotate` tool to collect structured feedback

If corrections provided, address them and re-present. No corrections means "approve" - you can proceed.

**Final Review** — after ALL tasks complete and pass code review and quality assurance.

Present options using `question` tool:

1. "Commit" — create a local commit with descriptive message
2. "Commit and push" — commit and push to remote branch
3. "Create pull request" — create PR for this work
4. "Start code review" — use `review_code` tool to run visual code review:
   - On Approve: present options 1-3 again
   - On Reject: iterate on fixes
