# Beads CLI Reference

Beads is a Git-backed issue tracker for AI agents. Use `bd` commands via the bash tool to manage project work across sessions.

## Quick Start

```bash
bd init                    # Initialize beads in current directory
bd ready                   # Show ready work (no blockers)
bd show <id>               # View issue details
bd create "Title" -t task  # Create new issue
bd update <id> --status in_progress  # Update status
bd close <id> --reason "Done"        # Complete work
bd sync                    # Sync with git
```

## Issue Types (`-t, --type`)

- `epic` - Large initiative containing multiple features/tasks
- `feature` - User-facing functionality
- `task` - Implementation unit (default)
- `bug` - Defect to fix
- `chore` - Maintenance work
- `spike` - Research/exploration

## Priorities (`-p, --priority`)

- `0` (P0 Critical) - Immediate attention required
- `1` (P1 High) - Important, do soon
- `2` (P2 Medium) - Standard priority (default)
- `3` (P3 Low) - Nice to have
- `4` (P4 Trivial) - Lowest priority

## Statuses (`-s, --status`)

- `open` - Available for work
- `in_progress` - Currently being worked on
- `blocked` - Waiting on something (dependency, review, external)
- `deferred` - Postponed for later
- `closed` - Completed

---

## Core Commands

### `bd create`

Create a new issue.

```bash
bd create "Title" [flags]
```

**Key Flags:**
- `-t, --type` - Issue type (e.g., `-t feature`)
- `-p, --priority` - Priority 0-4 (e.g., `-p 1`)
- `-d, --description` - Description text (e.g., `-d "Details..."`)
- `-a, --assignee` - Assign to someone (e.g., `-a developer`)
- `-l, --labels` - Comma-separated labels (e.g., `-l "review,urgent"`)
- `--parent` - Parent issue ID (e.g., `--parent bd-abc123`)
- `--acceptance` - Acceptance criteria (e.g., `--acceptance "Must pass tests"`)

**Examples:**

```bash
# Create an epic
bd create "User Authentication" -t epic -p 1

# Create a task under an epic
bd create "Implement login form" -t task --parent bd-a3f8e9 -d "Create React component for login"

# Create a bug with labels
bd create "Fix null pointer in auth" -t bug -p 0 -l "critical,production"
```

---

### `bd update`

Update one or more issues. If no ID provided, updates the last touched issue.

```bash
bd update [id...] [flags]
```

**Key Flags:**
- `-s, --status` - New status (e.g., `-s in_progress`)
- `-p, --priority` - New priority (e.g., `-p 1`)
- `-a, --assignee` - New assignee (e.g., `-a reviewer`)
- `-d, --description` - Update description (e.g., `-d "Updated details"`)
- `--add-label` - Add label(s) (e.g., `--add-label review`)
- `--remove-label` - Remove label(s) (e.g., `--remove-label wip`)
- `--set-labels` - Replace all labels (e.g., `--set-labels "done,verified"`)
- `--notes` - Additional notes (e.g., `--notes "Ready for review"`)
- `--parent` - Reparent issue (e.g., `--parent bd-newparent`)

**Examples:**

```bash
# Start working on a task
bd update bd-abc123 --status in_progress

# Hand off to reviewer
bd update bd-abc123 --status blocked --add-label review --assignee reviewer --notes "Ready for review"

# Reject from review back to developer
bd update bd-abc123 --status in_progress --remove-label review --assignee developer --notes "Fix: missing validation"
```

---

### `bd close`

Close one or more issues. If no ID provided, closes the last touched issue.

```bash
bd close [id...] [flags]
```

**Key Flags:**
- `-r, --reason` - Reason for closing (recommended)
- `--suggest-next` - Show newly unblocked issues

**Examples:**

```bash
# Close with reason
bd close bd-abc123 --reason "Implemented and verified against acceptance criteria"

# Close and see what's unblocked
bd close bd-abc123 --reason "Done" --suggest-next
```

---

### `bd show`

Show issue details.

```bash
bd show [id...] [flags]
```

**Key Flags:**
- `--children` - Show only children of this issue
- `--refs` - Show issues that reference this issue
- `--short` - Compact one-line output
- `--json` - JSON format output

**Examples:**

```bash
# View full details
bd show bd-abc123

# View children of an epic
bd show bd-epic123 --children

# JSON output for scripting
bd show bd-abc123 --json
```

---

### `bd list`

List issues with filtering.

```bash
bd list [flags]
```

**Key Flags:**
- `-s, --status` - Filter by status (e.g., `-s open`)
- `-t, --type` - Filter by type (e.g., `-t bug`)
- `-p, --priority` - Filter by priority (e.g., `-p 1`)
- `-a, --assignee` - Filter by assignee (e.g., `-a developer`)
- `-l, --label` - Filter by label, AND logic (e.g., `-l review`)
- `--label-any` - Filter by label, OR logic (e.g., `--label-any "bug,urgent"`)
- `--parent` - Filter by parent (e.g., `--parent bd-epic123`)
- `--all` - Include closed issues
- `--pretty` - Tree format display
- `--json` - JSON format output
- `-n, --limit` - Limit results (e.g., `-n 20`)

**Examples:**

```bash
# List open tasks
bd list -s open -t task

# List all issues for an epic
bd list --parent bd-epic123 --pretty

# Find high-priority bugs
bd list -t bug --priority-max 1

# JSON output for parsing
bd list --json | jq '.[] | select(.status=="open")'
```

---

### `bd ready`

Show ready work (issues with no blockers that are open or in_progress).

```bash
bd ready [flags]
```

**Key Flags:**
- `-a, --assignee` - Filter by assignee
- `-l, --label` - Filter by label
- `-t, --type` - Filter by type
- `-u, --unassigned` - Show only unassigned
- `--parent` - Filter to descendants of this issue
- `--pretty` - Tree format display
- `--json` - JSON format output

**Examples:**

```bash
# See all ready work
bd ready

# Ready work for a specific assignee
bd ready -a developer

# Ready work with review label
bd ready -l review
```

---

## Labels

Labels are free-form tags for categorization and workflow signaling.

### Managing Labels

```bash
# Add label to issue
bd label add bd-abc123 review

# Remove label from issue
bd label remove bd-abc123 wip

# List labels on an issue
bd label list bd-abc123

# List all unique labels in database
bd label list-all
```

### Using Labels in Updates

```bash
# Add labels during update
bd update bd-abc123 --add-label review --add-label needs-testing

# Remove labels during update
bd update bd-abc123 --remove-label wip

# Replace all labels
bd update bd-abc123 --set-labels "done,verified"
```

---

## Comments

Add discussion or notes to issues.

```bash
# List comments on an issue
bd comments bd-abc123

# Add a comment
bd comments add bd-abc123 "This is a comment"

# Add a comment from file
bd comments add bd-abc123 -f notes.txt

# JSON output
bd comments bd-abc123 --json
```

---

## Sync & Git Integration

```bash
# Sync database to JSONL (for git)
bd sync

# Show database info
bd info
```

**Recommended Git Workflow:**

```bash
git pull --rebase
bd sync
git add .beads/
git commit -m "Update beads"
git push
```

---

## JSON Output

Use `--json` flag for structured output parsing:

```bash
# List open issues as JSON
bd list -s open --json

# Parse with jq
bd list --json | jq '.[] | select(.priority <= 1)'

# Get issue IDs only
bd list --json | jq '.[].id'
```

**JSON Issue Structure:**

```json
{
  "id": "bd-a3f2dd",
  "title": "Implement feature X",
  "status": "open",
  "priority": 2,
  "issue_type": "task",
  "assignee": "developer",
  "labels": ["review"],
  "parent_id": "bd-epic123",
  "description": "Details...",
  "created_at": "2026-01-26T19:04:11Z",
  "updated_at": "2026-01-26T19:04:11Z"
}
```

---

## Error Handling

- `no beads database found` - Not initialized. Run `bd init`
- `task not found` - Invalid ID. Check with `bd list --json | jq '.[].id'`
- `database is locked` - Concurrent access. Wait and retry, or use `--lock-timeout 60s`

---

## Tips for Agents

- **Always check ready work first**: `bd ready --json`
- **Set status early**: Move to `in_progress` when you start
- **Use reasons**: Always provide `--reason` when closing
- **Add context**: Use `--description` and `--notes` for future agents
- **Check dependencies**: Look at `dependency_count` before starting
