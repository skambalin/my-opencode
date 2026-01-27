# Sub-Plan: `docs/WORKFLOW.md` Specification

This document outlines the detailed structure and content for the `docs/WORKFLOW.md` file. This file will serve as the "Source of Truth" for the AI agents to understand how to collaborate.

## 1. Document Structure

### 1.1 Introduction
*   **Purpose**: Define the standard operating procedure for the AI Software Team.
*   **Core Principle**: "Beads is our State". All work must be tracked, assigned, and updated in the beads database.

### 1.2 Team Roles & Responsibilities

| Role | Agent | Responsibilities | Key Constraints |
| :--- | :--- | :--- | :--- |
| **Architect** | Lead | High-level design, Roadmap, Epic/Feature creation, Task breakdown. | Do not write implementation code. |
| **Engineer** | Developer | Implementation, Unit Testing, Self-Verification. | Do not close tasks. Must hand off to Reviewer. |
| **QA** | Reviewer | Code Review, Acceptance Testing, Closing tasks. | Do not implement fixes (only request them). |

### 1.3 The Workflow Loop (State Machine)

The workflow follows a strict state machine implemented via `bd` status and labels.

#### Phase 1: Planning (Lead)
1.  **Analyze**: User Request -> Technical Design.
2.  **Create Epic**: `bd create "Name" -t epic -p 2`
3.  **Breakdown**: Create child tasks.
    *   `bd create "Task Name" -t task --parent <EPIC_ID> --description "AC details..."`
4.  **Assign**: `bd update <TASK_ID> --assignee Developer`

#### Phase 2: Execution (Developer)
1.  **Start**: `bd update <TASK_ID> --status in_progress`
2.  **Implement**: Write code, run tests.
3.  **Self-Verify**: Ensure all ACs are met.
4.  **Handoff**:
    *   Command: `bd update <TASK_ID> --status blocked --add-label review --assignee Reviewer --note "Ready for review"`
    *   *Note*: Status `blocked` here signals "Blocked on Review".

#### Phase 3: Validation (Reviewer)
1.  **Pickup**: Find tasks with label `review`.
2.  **Verify**: Read code, run user-provided verification steps/tests.
3.  **Decision**:
    *   **Pass**: `bd close <TASK_ID> --reason "Verified against AC"`
    *   **Fail**: `bd update <TASK_ID> --status in_progress --remove-label review --assignee Developer --note "Failed: <Specific Reasons>"`

### 1.4 Communication Standards

*   **Notes**: Use `--note` for brief updates.
*   **Descriptions**: Use `--description` for detailed AC and Tech Specs.
*   **Labels**:
    *   `review`: Ready for QA.
    *   `bug`: Found during review (optional, usually just use issue type).

### 1.5 Protocol Violations (Examples of what NOT to do)
*   **Developer**: Never run `bd close`.
*   **Reviewer**: Never fix code directly (unless trivial one-liners).
*   **Lead**: Never leave tasks unassigned in `in_progress`.

## 2. Implementation details for the file
*   Format: Markdown
*   Tone: Strict, Instructional (System Prompt style)
*   Location: `docs/WORKFLOW.md`
