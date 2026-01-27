# Refactoring Plan: Multi-Agent Workflow Plugin

## 1. Overview
Refactor `my-beads` plugin to simulate a software team (Lead, Developer, Reviewer) using `beads` (bd) for task management.

## 2. File Structure Changes

### 2.1 Documentation (`docs/`)
Create `docs/` folder to separate internal plugin instructions from user guides.
*   `docs/BEADS_CLI.md`: **Create/Update**. Reference for `bd` commands focused strictly on **task management** (create, update, close, list), **labels**, **comments/notes**, **statuses**, and **workflow examples**.
    *   **Exclude**: Configuration, integration (CI/CD), and automation documentation.
    *   **Content Generation**: Use `bd [command] --help` output and the existing `BEADS.md` to populate this.
*   `docs/WORKFLOW.md`: **New**. Defines the "Team Protocol" (roles, states, labels).
    *   **Source**: Internal Team Protocol based on Agile Best Practices and User Requirements (Lead -> Dev -> Reviewer flow).
    *   **Implementation Details**: See sub-plan `.opencode/plans/workflow_doc_spec.md`.

### 2.2 Root Directory
*   `AGENTS.md`: **Update**. Truncate to minimal instructions for *plugin developers* only (how to build/test the plugin).
*   `src/index.ts`: Update logic to load context from `docs/`.

## 3. Beads Configuration Standards (Verified against CLI)
*   **Issue Types** (`-t`): `epic`, `feature`, `task`, `bug`, `chore`, `spike`.
*   **Priorities** (`-p`):
    *   `0`: Critical (P0)
    *   `1`: High (P1)
    *   `2`: Medium (P2)
    *   `3`: Low (P3)
    *   `4`: Trivial (P4)
*   **Statuses** (`--status`): `open`, `in_progress`, `blocked`, `deferred`, `closed`.

## 4. Workflow Protocol (`docs/WORKFLOW.md`)
Defines the lifecycle of a task and agent responsibilities.

| Stage | Owner | Action | Beads Command / Convention |
| :--- | :--- | :--- | :--- |
| **Request** | Lead | Analyze & Plan | `bd create ... -t epic -p <0-4>` |
| **Planning** | Lead | Breakdown | `bd create ... -t task --parent <EPIC_ID>` |
| **Assignment** | Lead | Assign | `bd update <ID> --assignee Developer` |
| **Execution** | Developer | Implement | `bd update <ID> --status in_progress` |
| **Handoff** | Developer | Submit for Review | `bd update <ID> --status blocked --note "Ready for Review" --assignee Reviewer --add-label review` |
| **Review** | Reviewer | Validate | `bd close <ID>` (Pass) or `bd update <ID> --status in_progress --remove-label review --assignee Developer --note "Fix..."` (Fail) |

## 5. Agent Implementation (`src/agents/`)
Implement agents using **XML-structured prompts**.

**XML Template:**
```xml
<agent_role>
  <name>Role Name</name>
  <objective>One line purpose</objective>
  <responsibilities>
    <item>Responsibility 1</item>
  </responsibilities>
  <constraints>
    <item>Constraint 1</item>
  </constraints>
  <tools>
    <tool name="bd">Usage instructions</tool>
  </tools>
</agent_role>
```

### 5.1 Lead Agent (`lead.md`)
*   **Role**: Product Owner / Tech Lead.
*   **Scope**: High-level planning, grooming, ticket management.
*   **Tools**: Full `bd` access.
*   **References**:
    *   Agile/Scrum Workflow: [Atlassian Agile Guide](https://www.atlassian.com/agile)
    *   Beads CLI Reference: [Beads Docs](https://github.com/steveyegge/beads/blob/main/docs/CLI_REFERENCE.md)

### 5.2 Developer Agent (`developer.md`)
*   **Role**: Senior Engineer.
*   **Scope**: Implementation, Testing.
*   **Constraint**: Cannot close tickets. Must assign to Reviewer.
*   **Tools**: Edit/Write code, `bd update` (status/labels only).
*   **References**:
    *   TDD: [TDD Basics](https://www.agilealliance.org/glossary/tdd/)
    *   Code Reviews: [Google Engineering Practices](https://google.github.io/eng-practices/review/developer/)

### 5.3 Reviewer Agent (`reviewer.md`)
*   **Role**: QA / Code Reviewer.
*   **Scope**: Validation.
*   **Tools**: Read code, Run tests, `bd close` (if verified), `bd update` (if rejected).
*   **References**:
    *   Code Review Guide: [Google Code Review Guide](https://google.github.io/eng-practices/review/)
    *   Acceptance Criteria: [Writing Acceptance Criteria](https://www.productplan.com/glossary/acceptance-criteria/)

## 6. Plugin Logic (`src/index.ts`)
*   **Current**: Reads `BEADS.md`.
*   **New Logic**:
    1.  Read `docs/BEADS_CLI.md`.
    2.  Read `docs/WORKFLOW.md`.
    3.  Concatenate them: `const globalContext = beadsCli + "\n\n" + workflow;`.
    4.  Inject `globalContext` into the system prompt transform.

## 7. Execution Steps
1.  **Docs Setup**:
    *   Create `docs/`.
    *   Generate `docs/BEADS_CLI.md` (using `BEADS.md` + `bd --help`).
    *   Create `docs/WORKFLOW.md` (Refer to `.opencode/plans/workflow_doc_spec.md`).
    *   Rewrite `AGENTS.md`.
2.  **Code Update**:
    *   Modify `src/index.ts`.
3.  **Agents Creation**:
    *   `src/agents/lead.md`
    *   `src/agents/developer.md`
    *   `src/agents/reviewer.md`
4.  **Verification**:
    *   Check valid XML in agents.
    *   Check TypeScript compilation.
