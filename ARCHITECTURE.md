# Architecture

## Overview

The my-opencode plugin simulates a software development team through specialized AI agents. It implements an orchestration pattern where a primary "develop" agent delegates work to "implement", "groom", and "review" subagents, enabling parallel execution and structured workflows.

The plugin provides:

- Agent definition system with YAML frontmatter and markdown content
- Skills system for reusable, specialized task instructions
- Async agent discovery using Bun.Glob
- Custom tool for creating parallel independent work sessions
- Seamless integration with OpenCode through hooks

## Directory Structure

```
my-opencode/
├── src/
│   ├── index.ts                 # Plugin entry point
│   ├── agents/
│   │   ├── index.ts             # Agent loader
│   │   ├── develop.md           # Senior Software Engineer (orchestrator)
│   │   ├── implement.md         # Code Implementation Specialist
│   │   ├── groom.md             # Grooming Specialist
│   │   └── review.md            # Code Review Specialist
│   ├── skills/
│   │   └── jk/                  # Example skill
│   │       └── SKILL.md         # Skill definition
│   └── tools/
│       ├── index.ts             # Tools registry
│       └── sessions.ts          # Session creation tool
├── AGENTS.md                    # Agent usage documentation
├── ARCHITECTURE.md              # This file
├── CONTRIBUTING.md              # Contribution guidelines
└── package.json
```

## Components

### Plugin Entry Point (`src/index.ts`)

The main plugin file that exports a `Plugin` function. It provides hooks to OpenCode for tool registration, configuration modification, event handling, and system prompt transformations.

### Agent Loader (`src/agents/index.ts`)

Asynchronously discovers and loads agent definitions from markdown files. Uses glob patterns to scan for files, parses YAML frontmatter to extract configuration, and returns a dictionary of agent configs indexed by filename.

### Agent Format

Agents are defined as markdown files with YAML frontmatter:

**Frontmatter Fields:**

- `name` - Unique identifier for the agent (matches filename)
- `description` - Human-readable description of the agent's purpose
- `mode` - `primary` or `subagent`
- `model` - AI model to use (e.g., `zai-coding-plan/glm-4.7`)
- `color` - Display color for UI (hex format)
- `permission` - Optional permissions object with bash command patterns
- `tools` - Optional tool restrictions

**Markdown Content:**

- System prompt defining the agent's behavior, responsibilities, and protocols
- Structured sections for clarity (e.g., "STRICT PROTOCOL", "Core Responsibilities")

### Agent Types

**Primary Agent (`develop.md`)**

- Role: Senior Software Engineer / Orchestrator
- Mode: `primary`
- Git commit and push commands allowed
- Parses requirements, creates implementation plans, delegates tasks, tracks state across review cycles, synthesizes results, and follows post-completion workflow

**Subagents:**

- **`implement.md`**
  - Role: Code Implementation Specialist
  - Mode: `subagent`
  - Executes implementation tasks precisely as specified
  - Reports issues clearly and returns structured results

- **`groom.md`**
  - Role: Grooming Specialist
  - Mode: `subagent`
  - Read-only access (no code editing)
  - Analyzes high-level requirements
  - Creates detailed implementation plans with atomic tasks
  - Identifies dependencies and execution order
  - Estimates complexity and identifies risks
  - **Key Trait:** Strategic planning and task decomposition

- **`review.md`**
  - Role: Code Review Specialist
  - Mode: `subagent`
  - Read-only access (no edit permissions)
  - Validates changes against requirements and acceptance criteria
  - Checks code quality, style, and correctness
  - Returns structured review with approve/reject decision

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

Executed during plugin initialization to modify the OpenCode configuration. Loads all agent definitions asynchronously and merges agent configurations into the global config, making agents available for use in sessions. Also registers the plugin's skills directory with OpenCode.

### `event` Hook

Reserved for future event handling.

### `experimental.chat.system.transform` Hook

Reserved for future system prompt transformations.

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
2. `develop` (orchestrator)
3. Delegates via Task tool to:
   - `groom` (creates detailed plan) → reports back to `develop`
   - `implement` (executes) → reports back to `develop`
   - `review` (validates) → approve/reject back to `develop`
4. `develop` synthesizes and reports
5. Post-Completion Workflow
