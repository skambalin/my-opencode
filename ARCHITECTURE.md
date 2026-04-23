# Architecture

## Overview

The my-opencode plugin simulates a software development team through specialized AI agents. It implements an orchestration pattern where the primary agent ("team") delegates work to specialized subagents, enabling parallel execution and structured workflows.

The plugin provides:

- Agent definition system with YAML frontmatter and markdown content
- Skills system for reusable, specialized task instructions
- Async agent discovery using Bun.Glob
- Custom tool for creating parallel independent work sessions
- Session lifecycle management with persistent storage
- System prompt injection for session context and global rules
- Seamless integration with OpenCode through hooks

## Directory Structure

```
my-opencode/
├── src/
│   ├── index.ts                 # Plugin entry point
│   ├── constants.ts             # Shared constants (SHARE_DIR, SESSIONS_DIR)
│   ├── agents/
│   │   ├── index.ts             # Re-exports loader + hooks
│   │   ├── loader.ts            # Async agent discovery & parsing
│   │   ├── hooks.ts             # `config` hook merging agents into the OpenCode config
│   │   ├── ask.md               # Inquiry & Research Companion (primary)
│   │   ├── groom.md             # Task Grooming Specialist (primary)
│   │   ├── image.md             # Image Analysis Specialist (subagent)
│   │   ├── qa.md                # QA Engineer (subagent)
│   │   ├── team.md              # Team Orchestrator (primary)
│   │   └── tasks/               # Task templates referenced by team
│   │       ├── arch-design.md
│   │       ├── arch-review.md
│   │       ├── code-review.md
│   │       ├── image-analysis.md
│   │       ├── implementation.md
│   │       └── qa-verification.md
│   ├── prompts/
│   │   ├── index.ts             # Hook factories
│   │   ├── prompts.ts           # Session, system, message prompt builders
│   │   ├── system.md            # Global system prompt template
│   │   ├── message.md           # Per-message prompt template
│   │   └── claude-opus-4.6.md   # Model-specific system prompt overlay
│   ├── session/
│   │   ├── index.ts             # Re-exports
│   │   ├── hooks.ts             # `config`, `event` hook factories
│   │   └── storage.ts           # Session directory CRUD
│   ├── tools/
│   │   ├── index.ts             # Re-exports
│   │   ├── tools.ts             # Tool registry + `primaryTools` list
│   │   ├── hooks.ts             # `tool` and `tool.definition` hook factories
│   │   └── sessions.ts          # session_create / session_read / session_handoff
│   ├── cmux/
│   │   ├── index.ts             # Re-exports
│   │   ├── hooks.ts             # `event` hook for status & notifications
│   │   └── commands.ts          # cmux CLI helpers
│   ├── plannotator/
│   │   ├── index.ts             # Re-exports
│   │   ├── review.ts            # `review_code` tool factory
│   │   └── annotate.ts          # `review_annotate` tool factory
│   └── skills/
│       ├── agent-browser/SKILL.md
│       └── product-brainstorming/SKILL.md
├── vendor/                      # Workspace packages (e.g. @plannotator/sdk)
├── ARCHITECTURE.md              # This file
├── CONTRIBUTING.md
└── package.json
```

## Components

### Plugin Entry Point (`src/index.ts`)

The main plugin file that exports a `Plugin` function. It initializes the prompts and session hook modules, then provides hooks to OpenCode for tool registration, configuration modification, event handling, and system prompt transformations.

### Constants (`src/constants.ts`)

Defines shared path constants used across the plugin:

- `SHARE_DIR` - Base directory for OpenCode data (`~/.local/share/opencode`)
- `SESSIONS_DIR` - Session storage root (`~/.local/share/opencode/session-data`)

### Agent Loader (`src/agents/loader.ts`)

Asynchronously discovers and loads agent definitions from markdown files. Uses `Bun.Glob('*.md')` to scan the top-level `src/agents/` directory (subdirectories such as `tasks/` are intentionally not scanned), parses YAML frontmatter via `gray-matter` to extract configuration, and rewrites markdown-relative references (e.g. `./tasks/code-review.md`) to absolute paths so prompts can reference task templates portably. Returns a dictionary of agent configs indexed by filename.

The `config` hook in `src/agents/hooks.ts` deep-merges each loaded agent config into `config.agent[name]` using `es-toolkit`'s `toMerged`, allowing user overrides in `opencode.json` to take precedence.

### Agent Format

Agents are defined as markdown files with YAML frontmatter:

**Frontmatter Fields:**

- `name` - Unique identifier for the agent (matches filename)
- `description` - Human-readable description of the agent's purpose
- `mode` - `primary` or `subagent`
- `model` - AI model to use (e.g., `opencode-go/kimi-k2.6`)
- `color` - Display color for UI (hex format)
- `permission` - Optional permissions object with bash command patterns
- `tools` - Optional tool restrictions

**Markdown Content:**

- System prompt defining the agent's behavior, responsibilities, and protocols
- Structured sections for clarity (e.g., "STRICT PROTOCOL", "Core Responsibilities")

### Agent Types

**Primary Agents:**

- **`team.md`**
  - Role: Team Orchestrator (Technical PM)
  - Mode: `primary`
  - Color: `#8B5CF6`
  - Variant: `high`
  - Permissions: `edit: deny`, `question: allow`, `external_directory: allow`, `pty_*: deny`, `bash: { 'git *': allow }`
  - Coordinates specialized development roles to deliver complex development tasks
  - Delegates to subagents and uses task templates from `src/agents/tasks/` (`arch-design`, `arch-review`, `code-review`, `image-analysis`, `implementation`, `qa-verification`)

- **`ask.md`**
  - Role: Inquiry & Research Companion
  - Mode: `primary`
  - Color: `#3B82F6`
  - Permissions: `edit: deny`, `question: allow`, `external_directory: allow`, `pty_*: deny`
  - Read-only research / Q&A primary agent

- **`groom.md`**
  - Role: Task Grooming Specialist
  - Mode: `primary`
  - Color: `#14B8A6`
  - Permissions: `edit: deny`, `question: allow`, `external_directory: allow`, `pty_*: deny`
  - Collaborates with the user to convert vague requests into structured specifications with tasks, dependencies, and acceptance criteria

**Subagents:**

- **`image.md`**
  - Role: Image Analysis Specialist
  - Mode: `subagent`
  - Color: `#EC4899`
  - Model: `opencode-go/kimi-k2.6`
  - Tools: `edit: false` (read-only)
  - Analyzes images, extracts text, describes visual content, and compares images
  - Returns structured observations with clear uncertainty labeling

- **`qa.md`**
  - Role: QA Engineer
  - Mode: `subagent`
  - Color: `#EF4444`
  - Model: `opencode-go/kimi-k2.6`
  - No frontmatter-level tool/permission restrictions; read-only behavior is enforced by the agent prompt
  - Verifies implementations through browser automation, API testing, and visual regression
  - Uses the bundled `agent-browser` skill for UI testing and `curl` for API testing
  - Returns structured test results with pass/fail verdict and evidence

### Session Module (`src/session/`)

Manages session lifecycle and environment configuration. The module is initialized in the plugin entry point and provides hooks that integrate with OpenCode's session system.

**Session Hooks (`session/hooks.ts`)**

Creates two session lifecycle hooks:

- `config` — Extends `config.permission` (and the per-agent permissions of `explore`, `team`, `groom`, `general`, `ask`) so that `edit` and `external_directory` rules include `'*/opencode/session-data/*': 'allow'`. This lets these agents freely read/write inside session storage directories regardless of the workspace root. Implementation note: a glob wildcard is used because absolute session paths were not honored by the permission system at the time of writing.
- `event` — Manages session directory lifecycle. On `session.created`, creates the session directory; on `session.deleted`, removes it.

**Session Storage (`session/storage.ts`)**

Manages session directory CRUD at `~/.local/share/opencode/session-data/{sessionID}`. Exports:

- `getSessionDir` - Resolves the directory path for a session ID
- `createSessionDir` - Creates the session directory (recursive)
- `deleteSessionDir` - Removes the session directory

### Prompts Module (`src/prompts/`)

Handles system, session, and per-message prompt injection. Builds a `<system-reminder>` block that is appended to the system message at the start of each chat turn, and a separate per-message `<system-reminder>` injected into the last user message.

**Prompts Hooks (`prompts/index.ts`)**

Creates two hooks:

- `systemTransform` — Builds the system reminder by concatenating the session prompt (if a session is available) and the system prompt (global template + optional model-specific overlay), then pushes a single `<system-reminder>` block onto `output.system`.
- `messagesTransform` — Finds the last user message, builds the message-specific reminder via `getMessagePrompt`, and pushes a synthetic text part containing the `<system-reminder>` block onto that message's `parts` array.

**Prompt Builders (`prompts/prompts.ts`)**

- `getSessionPrompt(session)` — Returns the lines for the session info block (Session ID and session storage directory). Uses `session.parentID` if present so subagent sessions inherit their parent session's identity.
- `getSystemPrompt({ model })` — Reads `system.md` and interpolates `{MODEL_ID}` and `{PROVIDER_ID}`. If a model-specific file `${model.id}.md` exists alongside (e.g. `claude-opus-4.6.md`), its contents are appended.
- `getMessagePrompt({ agent, model })` — Reads `message.md` (if present) and interpolates `{MODEL_ID}`, `{PROVIDER_ID}`, `{AGENT}`. Optionally also appends `${model.modelID}.message.md` if it exists.

**Prompt Templates**

- `prompts/system.md` — Global system prompt: model identity, session storage usage, and the strict "use the question tool" rule.
- `prompts/message.md` — Per-message reminder enforcing pre-action checkpoint rules.
- `prompts/claude-opus-4.6.md` — Model-specific overlay (e.g. "never read images directly, delegate to image agent").

### Skills (`src/skills/`)

Skills provide reusable, specialized task instructions that can be loaded on demand. Each skill is a self-contained directory with a `SKILL.md` definition file.

**Skill Format:**

Skills are defined as markdown files with YAML frontmatter containing at least `name` and `description`, optionally `allowed-tools`, followed by markdown content with instructions and context.

**Skill Registration:**

Skills are registered automatically by the `config` hook in `src/index.ts`, which prepends `src/skills/` to `config.skills.paths` so the plugin's bundled skills are loaded first.

**Bundled skills:**

- `agent-browser` — Browser automation CLI for AI agents
- `product-brainstorming` — Thinking partner for product/problem-space exploration

### Tools (`src/tools/`)

**Tools Registry (`src/tools/tools.ts`)**

Exports `createTools(ctx)` which returns the full tool registry, `createToolUpdateHandlers(ctx)` which returns per-tool `tool.definition` handlers, and a `primaryTools` array listing tool names that should be exposed only to primary agents (pushed into `config.experimental.primary_tools` from `src/index.ts`).

Currently registered tools:

- **`session_create`** (`src/tools/sessions.ts`) — Creates an independent session for parallel work
  - Args: `prompt` (string, required), `title` (string, optional), `agent` (string, optional)
  - Returns the new session ID; the initial prompt is sent fire-and-forget and the caller is told to use `session_read` to fetch results
  - The description is dynamically rewritten by a `tool.definition` handler that appends the live list of available primary agents (`addSessionAgentsToToolDescription`)

- **`session_handoff`** (`src/tools/sessions.ts`) — Opens a new session in the TUI and pre-fills its prompt input via `client.tui.executeCommand({ command: 'session_new' })` + `client.tui.appendPrompt(...)`. The user reviews and submits manually.
  - Args: `prompt` (string, required)

- **`session_read`** (`src/tools/sessions.ts`) — Reads the last assistant message from a session by ID and returns its concatenated text content
  - Args: `sessionId` (string, required)
  - Returns a "still working" sentinel string if the agent has not finished its current turn

- **`review_code`** (`src/plannotator/review.ts`) — Code review tool backed by the vendored `@plannotator/sdk`

- **`review_annotate`** (`src/plannotator/annotate.ts`) — Inline annotation tool backed by `@plannotator/sdk`
  - Args: `filePath` (string, optional), `content` (string, optional)

All five tool names are listed in `primaryTools` so they are only available to primary agents.

### cmux Module (`src/cmux/`)

Optional integration with the cmux terminal multiplexer environment. The hook factory short-circuits to a no-op when `isCmuxEnvironment()` returns false, so the module has no effect outside of cmux.

When active, the `event` hook reacts to OpenCode session events and:

- Sets a per-session cmux status (`{Agent}: {sessionTitle}`) when a session becomes busy and clears it when the session goes idle / errors / on instance disposal.
- Emits desktop notifications via cmux for `session.idle` ("agent completed his task"), `question.asked` ("needs your input"), `permission.asked` ("needs your permission"), and `session.error`.
- Filters sub-agent sessions out of all events except `permission.asked` so the user is only notified about the parent session.

CLI helpers (`commands.ts`) wrap the cmux CLI for status updates and notifications.

### plannotator Module (`src/plannotator/`)

Implements the `review_code` and `review_annotate` tools. Backed by the vendored workspace package `@plannotator/sdk` (declared in `package.json` `workspaces: ["vendor/*"]` and consumed via `workspace:*`).

- `review.ts` exports `createReviewCodeTool(client)` — code review tool registered as `review_code`.
- `annotate.ts` exports `createReviewAnnotateTool(client)` — inline annotation tool registered as `review_annotate`.

Both tools are listed in `primaryTools` so they are exposed only to primary agents.

## Hooks

The plugin implements the following hooks in `src/index.ts`:

### `tool` Hook

Registers all custom tools: `session_create`, `session_handoff`, `session_read`, `review_code`, `review_annotate` (see Tools section).

### `tool.definition` Hook

Dispatches per-tool definition rewriters from `createToolUpdateHandlers`. Currently used to append the live list of available primary agents to the `session_create` description.

### `config` Hook

- Initializes `config.experimental` and pushes `primaryTools` into `config.experimental.primary_tools`.
- Prepends the bundled skills directory to `config.skills.paths`.
- Delegates to `agentsHooks.config` to load and merge all agent definitions into `config.agent`.
- Delegates to `sessionHooks.config` to extend `edit`/`external_directory` permissions for session storage directories on the global config and on agents `explore`, `team`, `groom`, `general`, `ask`.

### `event` Hook

Runs `sessionHooks.event` and `cmuxHooks.event` in parallel.

- `sessionHooks.event` — Creates / removes the per-session directory under `~/.local/share/opencode/session-data/{sessionID}` on `session.created` / `session.deleted`.
- `cmuxHooks.event` — Active only when `isCmuxEnvironment()` is true. Reacts to `session.idle`, `question.asked`, `permission.asked`, `session.error`, `session.status`, `session.updated`, and `server.instance.disposed` to set/clear cmux session statuses and emit desktop notifications.

### `experimental.chat.system.transform` Hook

Delegates to `promptsHooks.systemTransform`. Appends a single `<system-reminder>` block containing the session info (ID and session storage directory) and the global system prompt (with optional model-specific overlay) to the system message.

### `experimental.chat.messages.transform` Hook

Delegates to `promptsHooks.messagesTransform`. Injects a synthetic text part containing the per-message `<system-reminder>` into the last user message.

## Design Principles

### Async-First

- Agent discovery uses async `Bun.Glob.scan`
- All file I/O operations are asynchronous
- Hooks return promises for async operations

### Minimal Boilerplate

- Agents defined in simple markdown files with YAML frontmatter
- No manual registration required - auto-discovery via glob pattern
- Convention over configuration for agent naming and structure

### Convention Over Configuration

- Agent files named by agent ID (`team.md`, `ask.md`, etc.)
- All top-level markdown files in `src/agents/` are automatically loaded
- Standardized frontmatter fields define agent behavior

### Strict Protocols

- Each agent has a STRICT PROTOCOL section defining non-negotiable rules
- Self-correction protocols prevent common mistakes
- Structured output formats ensure consistent results

## Agent Orchestration Pattern

The plugin ships three primary agents (`team`, `ask`, `groom`) that the user interacts with directly. Each primary agent can delegate work to subagents (`image`, `qa`) via the Task tool, and `team` additionally drives structured workflows by loading task templates from `src/agents/tasks/` (`arch-design`, `arch-review`, `code-review`, `image-analysis`, `implementation`, `qa-verification`). Subagent results are synthesized back to the primary agent, which then presents the outcome to the user.
