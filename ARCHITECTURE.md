# Architecture

## Overview

The my-opencode plugin simulates a software development team through specialized AI agents. It implements an orchestration pattern where primary agents ("develop" and "team") delegate work to specialized subagents, enabling parallel execution and structured workflows.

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
│   │   ├── index.ts             # Agent loader
│   │   ├── develop.md           # Senior Software Engineer (orchestrator)
│   │   ├── image.md             # Image Analysis Specialist
│   │   ├── implement.md         # Code Implementation Specialist
│   │   ├── qa.md                # QA Engineer
│   │   ├── review.md            # Code Review Specialist
│   │   └── team.md              # Team Orchestrator (Technical PM)
│   ├── prompts/
│   │   ├── index.ts             # Prompt hooks (systemTransform, compacting, messagesTransform)
│   │   ├── prompts.ts           # Session, global, and message prompt builders
│   │   ├── global.md            # Global system reminder content
│   │   └── message.md           # Per-message prompt template
│   ├── session/
│   │   ├── index.ts             # Re-exports
│   │   ├── hooks.ts             # Session hooks (config, event, shell.env)
│   │   └── storage.ts           # Session directory management
│   ├── skills/
│   └── tools/
│       ├── index.ts             # Tools registry
│       └── sessions.ts          # Session creation tool
├── ARCHITECTURE.md              # This file
├── CONTRIBUTING.md              # Contribution guidelines
└── package.json
```

## Components

### Plugin Entry Point (`src/index.ts`)

The main plugin file that exports a `Plugin` function. It initializes the prompts and session hook modules, then provides hooks to OpenCode for tool registration, configuration modification, event handling, session compacting, and system prompt transformations.

### Constants (`src/constants.ts`)

Defines shared path constants used across the plugin:

- `SHARE_DIR` - Base directory for OpenCode data (`~/.local/share/opencode`)
- `SESSIONS_DIR` - Session storage root (`~/.local/share/opencode/session-data`)

### Agent Loader (`src/agents/index.ts`)

Asynchronously discovers and loads agent definitions from markdown files. Uses glob patterns to scan for files, parses YAML frontmatter to extract configuration, and returns a dictionary of agent configs indexed by filename.

### Agent Format

Agents are defined as markdown files with YAML frontmatter:

**Frontmatter Fields:**

- `name` - Unique identifier for the agent (matches filename)
- `description` - Human-readable description of the agent's purpose
- `mode` - `primary` or `subagent`
- `model` - AI model to use (e.g., `opencode-go/kimi-k2.5`)
- `color` - Display color for UI (hex format)
- `permission` - Optional permissions object with bash command patterns
- `tools` - Optional tool restrictions

**Markdown Content:**

- System prompt defining the agent's behavior, responsibilities, and protocols
- Structured sections for clarity (e.g., "STRICT PROTOCOL", "Core Responsibilities")

### Agent Types

**Primary Agents:**

- **`develop.md`**
  - Role: Senior Software Engineer / Orchestrator
  - Mode: `primary`
  - Git commit and push commands allowed
  - Parses requirements, creates implementation plans, delegates tasks, tracks state across review cycles, synthesizes results, and follows post-completion workflow

- **`team.md`**
  - Role: Team Orchestrator (Technical PM)
  - Mode: `primary`
  - Color: `#8B5CF6`
  - Permissions: edit deny, question allow, bash `git *` allow
  - Coordinates specialized development roles (12 team roles) to deliver complex tasks
  - Implements task delegation with parallel groups, TODO tracking, and review loops (max 5 iterations)
  - Provides 7 task templates: Architecture Design, Architecture Review, Code Review, Implementation, QA Review, Image Analysis, User Review

**Subagents:**

- **`implement.md`**
  - Role: Code Implementation Specialist
  - Mode: `subagent`
  - Executes implementation tasks precisely as specified
  - Reports issues clearly and returns structured results

- **`review.md`**
  - Role: Code Review Specialist
  - Mode: `subagent`
  - Read-only access (no edit permissions)
  - Validates changes against requirements and acceptance criteria
  - Checks code quality, style, and correctness
  - Returns structured review with approve/reject decision

- **`image.md`**
  - Role: Image Analysis Specialist
  - Mode: `subagent`
  - Read-only access (no edit permissions)
  - Analyzes images, extracts text, describes visual content, and compares images
  - Uses vision-capable model (`opencode-go/kimi-k2.5`)
  - Returns structured observations with clear uncertainty labeling

- **`qa.md`**
  - Role: QA Engineer
  - Mode: `subagent`
  - Read-only access (no edit permissions)
  - Verifies implementations through browser automation, API testing, and visual regression
  - Uses `agent-browser` skill for UI testing, `curl` for API testing
  - Uses model (`opencode-go/kimi-k2.5`)
  - Returns structured test results with pass/fail verdict and evidence

### Session Module (`src/session/`)

Manages session lifecycle and environment configuration. The module is initialized in the plugin entry point and provides hooks that integrate with OpenCode's session system.

**Session Hooks (`session/hooks.ts`)**

Creates three session lifecycle hooks:

- `config` - Extends permissions for `explore` and `plan` agents to allow edit and external directory access to session-data directories. Also extends the global config permissions.
- `event` - Manages session directory lifecycle. On `session.created`, creates a session directory. On `session.deleted`, removes the session directory.
- `shellEnv` - Sets `OPENCODE_SESSION_ID` and `OPENCODE_SESSION_DIR` environment variables for shell commands. (Note: defined but not yet registered in the plugin entry point.)

**Session Storage (`session/storage.ts`)**

Manages session directory CRUD at `~/.local/share/opencode/session-data/{sessionID}`. Exports:

- `getSessionDir` - Resolves the directory path for a session ID
- `createSessionDir` - Creates the session directory (recursive)
- `deleteSessionDir` - Removes the session directory

### Prompts Module (`src/prompts/`)

Handles system prompt injection to provide session context and global rules to all conversations. The module builds a `<system-reminder>` block that is appended to system messages and compaction context.

**Prompts Hooks (`prompts/index.ts`)**

Creates three prompt hooks:

- `systemTransform` - Appends the system reminder block to the system message during chat.
- `compacting` - Appends the system reminder block to the context during conversation compaction, ensuring session info and global rules survive compaction.
- `messagesTransform` - Injects per-message prompts into the last user message's parts array. Finds the last user message, extracts agent and model info, renders the message template with model identifiers, and pushes a synthetic text part.

The `systemTransform` and `compacting` hooks build the same `<system-reminder>` block containing session info (ID and directory path) and global prompt content, separated by a divider.

**Prompt Builders (`prompts/prompts.ts`)**

- `getSessionPrompt(session)` - Returns session ID and session directory path. Uses the parent session ID when available (for subagent sessions).
- `getGlobalPrompt()` - Reads and returns the content of `global.md`.
- `getMessagePrompt(agent, model)` - Reads the `message.md` template, replaces `{modelID}` and `{providerID}` placeholders with model info, returns the rendered string.

**Global Prompt (`prompts/global.md`)**

Contains global rules and guidelines injected into every conversation:

- Session storage guidelines for using the session directory

### Skills (`src/skills/`)

Skills provide reusable, specialized task instructions that can be loaded on demand. Each skill is a self-contained directory with a `SKILL.md` definition file.

**Skill Format:**

Skills are defined as markdown files with YAML frontmatter containing `name` and `description` fields, followed by markdown content with instructions and context.

**Frontmatter Fields:**

- `name` - Unique identifier for the skill (matches directory name)
- `description` - Human-readable description shown in skill listings

**Skill Registration:**

Skills are registered automatically via the `config` hook. The plugin prepends the `src/skills/` directory to OpenCode's skill paths.

### Tools (`src/tools/`)

**Tools Registry (`src/tools/index.ts`)**
Exports a dictionary of tool definitions for the plugin.

**Session Creation Tool (`src/tools/sessions.ts`)**

- Tool Name: `session_create`
- Purpose: Create independent sessions for parallel work
- Uses schema validation for arguments
- Arguments:
  - `title` (optional): Session title
  - `prompt` (required): Initial instruction/task description
  - `agent` (optional): Agent type (assistant, build, plan, fast, develop)

## Hooks

The plugin implements several hooks to integrate with OpenCode:

### `tool` Hook

Provides custom tools to the OpenCode runtime. Currently exposes `session_create` tool.

### `config` Hook

Executed during plugin initialization to modify the OpenCode configuration. Loads all agent definitions asynchronously and merges agent configurations into the global config, making agents available for use in sessions. Registers the plugin's skills directory with OpenCode. Delegates to `sessionHooks.config` to extend permissions for session-data directories on the global config, `explore`, and `plan` agents.

### `event` Hook

Delegates to `sessionHooks.event`. Manages session directory lifecycle:

- On `session.created` — creates a session directory at `~/.local/share/opencode/session-data/{sessionID}`
- On `session.deleted` — removes the session directory

### `experimental.chat.system.transform` Hook

Delegates to `promptsHooks.systemTransform`. Appends a `<system-reminder>` block to the system message containing session info (ID, directory path) and global prompt content (rules and guidelines).

### `experimental.session.compacting` Hook

Delegates to `promptsHooks.compacting`. Appends the same `<system-reminder>` block to the compaction context, ensuring session info and global rules persist through conversation compaction.

### `experimental.chat.messages.transform` Hook

Delegates to `promptsHooks.messagesTransform`. Injects per-message context (model/agent identifier) into the last user message as a synthetic text part, enabling model-aware prompt injection.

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

- Agent files named by agent ID (`develop.md`, `implement.md`, etc.)
- All markdown files in `src/agents/` are automatically loaded
- Standardized frontmatter fields define agent behavior

### Strict Protocols

- Each agent has a STRICT PROTOCOL section defining non-negotiable rules
- Self-correction protocols prevent common mistakes
- Structured output formats ensure consistent results

## Agent Orchestration Pattern

The plugin implements a hierarchical agent orchestration pattern:

1. User Request
2. `develop` or `team` (orchestrator)
3. Delegates via Task tool to:
   - `implement` (executes) → reports back to orchestrator
   - `review` (validates) → approve/reject back to orchestrator
   - `image` (analyzes) → visual observations back to orchestrator
   - `qa` (tests) → pass/fail results back to orchestrator
4. Orchestrator synthesizes and reports
5. Post-Completion Workflow
