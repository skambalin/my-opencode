# Beads AI Task Management

Beads is a Git-backed issue tracker for AI agents. Use `bd` commands via the bash tool to manage project work across sessions.

## When to Use Beads vs Built-in Todolist

**Use Beads when:**
- Working on multi-session projects that need persistence across conversations
- Need Git-backed task tracking (issues stored in `.beads/` directory)
- Collaborating with multiple agents or humans on shared tasks
- Need to track dependencies between tasks
- Want structured metadata (priority, type, status, owner)

**Use built-in todolist when:**
- Single exploratory coding session, no persistence needed
- Quick note-taking without long-term tracking
- No need to reference tasks across multiple agent invocations

## Core Commands

All examples use `--json` flag for structured output parsing.

### Check for ready work
List all open/in-progress tasks with no blocking dependencies:

```bash
bd ready --json
```

**Output structure:**
```json
[
  {
    "id": "bd-a3f2dd",
    "title": "Implement feature X",
    "status": "open",
    "priority": 2,
    "issue_type": "task",
    "owner": "you@example.com",
    "created_at": "2026-01-26T19:04:11.429195+06:00",
    "created_by": "Agent Name",
    "updated_at": "2026-01-26T19:04:11.429195+06:00",
    "dependency_count": 0,
    "dependent_count": 0
  }
]
```

### Create tasks
```bash
# Simple task
bd create "Fix bug in auth module" -t task -p 2

# Feature with parent relationship
bd create "Add OAuth provider" -t feature --parent bd-a3f2dd

# Task with description (recommended)
bd create "Refactor database layer" --description "Extract query logic into separate module for easier testing"
```

**Parameters:**
- `-t, --type`: task | feature | bug | spike | chore (default: task)
- `-p, --priority`: 1 (critical) to 5 (low) (default: 3)
- `--parent ID`: Make this a subtask of another issue
- `--description`: Provide context for future agents

### Update status
```bash
# Mark as in progress
bd update bd-a3f2dd --status in_progress

# Mark as blocked with note
bd update bd-a3f2dd --status blocked --note "Waiting for API response from external service"

# Change priority
bd update bd-a3f2dd --priority 1
```

**Valid statuses:** open | in_progress | blocked | deferred | closed

### Complete tasks
```bash
bd close bd-a3f2dd --reason "Implemented and tested successfully"
```

**Why include `--reason`**: Helps future agents understand what was done and why.

### List all tasks
```bash
bd list --json
```

Returns all issues (open and closed) in JSON format. Useful for searching across all work.

## Workflow Pattern for Agents

1. **Check available work**
   ```bash
   bd ready --json | jq '.[] | select(.status=="open") | .id + ": " + .title'
   ```

2. **Pick a task** (filter by priority or type if needed)
   ```bash
   bd ready --json | jq '.[0]' # Get highest-priority open task
   ```

3. **Mark as in progress** to signal you're working on it
   ```bash
   bd update bd-xyz --status in_progress
   ```

4. **Work on the task** (implement, test, etc.)

5. **Close when done** with a summary
   ```bash
   bd close bd-xyz --reason "Implementation complete with unit tests"
   ```

## Error Handling

### Beads not initialized
**Error message:** `Error: no beads database found`

**Cause**: Project hasn't run `bd init` yet.

**Response**:
- Check if `.beads/` directory exists
- If missing, initialize: `bd init`
- If permission error, verify write access to project directory

### Invalid task ID
**Error message:** `task not found` or `invalid task ID`

**Cause**: Task ID doesn't exist or was mistyped.

**Response**:
- Verify task ID with: `bd list --json | jq '.[].id'`
- Check spelling (IDs are case-sensitive)
- Task may be closed (still in list but status="closed")

### JSON parsing errors
**Cause**: Command output not JSON, or jq filter invalid.

**Response**:
- Remove `--json` flag to see human-readable output
- Verify jq filter syntax
- Use `jq .` to validate JSON structure

### Database locked
**Error message:** `database is locked` or timeout error

**Cause**: Another agent is writing to the database.

**Response**:
- Wait a few seconds and retry
- Use `--lock-timeout 60s` flag for longer timeout
- Check for running `bd daemon` processes

## Common Patterns

**Count tasks by status:**
```bash
bd list --json | jq 'group_by(.status) | map({status: .[0].status, count: length})'
```

**Find high-priority work:**
```bash
bd list --json | jq '.[] | select(.priority <= 2 and .status != "closed")'
```

**Search by title:**
```bash
bd list --json | jq '.[] | select(.title | contains("auth"))'
```

## Tips for Agents

- **Always check ready work first**: Use `bd ready --json` before creating new tasks
- **Set status early**: Move tasks to `in_progress` immediately when you start
- **Use reasons**: Always provide `--reason` when closing tasks—helps next agent understand your work
- **Keep descriptions brief**: Add context to complex tasks so future agents understand the why
- **Check for blockers**: Look at `dependency_count` before starting a task
