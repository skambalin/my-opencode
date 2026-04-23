# my-opencode Plugin

An OpenCode plugin that simulates a software development team through specialized AI agents, implementing an orchestration pattern where work is delegated across multiple specialized agents.

## Purpose

This plugin creates a collaborative development environment by implementing five specialized AI agents:

- **team** (Team Orchestrator): Coordinates specialized development roles to deliver complex development tasks
- **ask** (Inquiry & Research Companion): Read-only agent for research, exploration, and answering questions
- **groom** (Task Grooming Specialist): Collaborates with the user to convert vague requests into structured specifications with tasks, dependencies, and acceptance criteria
- **image** (Image Analysis Specialist): Analyzes images, extracts text, describes visual content, and compares layouts
- **qa** (QA Engineer): Verifies implementations through browser automation, API testing, and visual regression

The agents work together through a delegation pattern where `team` orchestrates the workflow, enabling efficient parallel development.

## Features

- **Custom Agents**: Five specialized AI agents with distinct roles and responsibilities
  - `team` - Team orchestrator for project management and coordination (primary)
  - `ask` - Inquiry & research companion for read-only exploration (primary)
  - `groom` - Grooming specialist for task refinement and specification (primary)
  - `image` - Image analysis agent for visual content inspection (subagent)
  - `qa` - QA engineer for verification through browser/API testing (subagent)

- **Custom Tools**: Five tools registered into `experimental.primary_tools` (available to primary agents)
  - `session_create` - Spawn an independent session for parallel work; takes `prompt` (required), `title` (optional), `agent` (optional)
  - `session_handoff` - Open a new session in the TUI with a pre-filled prompt for the user to review and submit
  - `session_read` - Read the last assistant message from a session by ID and return its concatenated text content
  - `review_code` - Code review tool backed by the vendored `@plannotator/sdk` workspace package
  - `review_annotate` - Inline code annotation tool backed by `@plannotator/sdk`

- **Custom Skills**: Reusable, specialized task instructions
  - Skills provide on-demand context for specific tasks
  - Defined as markdown files with YAML frontmatter
  - Automatically discovered from `src/skills/` directory and prepended to OpenCode's skill search paths
  - Bundled skills:
    - `agent-browser` - Browser automation CLI for AI agents
    - `product-brainstorming` - Thinking partner for product/problem exploration

- **Prompt Injection**: System and per-message prompt injection via OpenCode hooks
  - Session context and global rules appended to system messages
  - Per-message model-aware prompts injected into user messages

- **OpenCode Hooks**: Multiple lifecycle hooks wired in `src/index.ts`
  - `config` - Loads agents, registers skills paths, extends permissions for session storage, registers primary tools
  - `event` - Manages session directory lifecycle and dispatches cmux notifications/status updates (when running inside cmux)
  - `tool` - Registers all five custom tools
  - `tool.definition` - Dynamically appends the live agent list to `session_create`'s description
  - `experimental.chat.system.transform` - Appends a `<system-reminder>` block (session info + global rules) to the system message
  - `experimental.chat.messages.transform` - Injects a per-message `<system-reminder>` into the last user message

## Installation

1. Clone or navigate to the plugin directory:

   ```bash
   cd /path/to/my-opencode
   ```

2. Install dependencies:

   ```bash
   bun install
   ```

3. Add the plugin to your OpenCode configuration file (`~/.config/opencode/opencode.json`):

   > **Note:** This plugin requires two additional OpenCode plugins to function correctly:
   >
   > - `opencode-pty` — provides PTY session management tools
   > - `@tarquinen/opencode-dcp` — optimizes conversation context by pruning obsolete tool outputs
   >
   > All three plugins must be listed together in the `plugin` array.

   ```json
   {
     "plugin": ["opencode-pty", "@tarquinen/opencode-dcp", "/absolute/path/to/my-opencode"]
   }
   ```

4. Restart OpenCode to load the plugin

## Uninstallation

To remove the plugin:

1. Edit your OpenCode configuration file (`~/.config/opencode/opencode.json`)
2. Remove the plugin entry:

   ```json
   {
     "plugin": []
   }
   ```

   Or simply delete the line containing the my-opencode path if you have other plugins

3. Restart OpenCode

## Development

```bash
# Install dependencies
bun install

# Type checking
bun run check-types

# Format code
bun run format

# Verify formatting
bun run format:check
```

## Documentation

- [Contributing Guidelines](CONTRIBUTING.md) - Information about commit message format and pull request process
- [Architecture Documentation](ARCHITECTURE.md) - Detailed technical architecture and design patterns

## Technical Details

- **Runtime**: Bun
- **Plugin Type**: Module
- **Main Entry Point**: `src/index.ts`
- **Dependencies**:
  - `@opencode-ai/plugin` - OpenCode plugin framework
  - `@opencode-ai/sdk` - OpenCode SDK client
  - `@plannotator/sdk` - Vendored workspace package powering the review tools
  - `es-toolkit` - Utilities (used for deep merging in hooks)
  - `gray-matter` - Frontmatter parsing
  - `zod` - Schema validation
- **Dev dependencies**: `typescript`, `prettier`, `@prettier/plugin-xml`, `bun-types`

## License

See package.json for license information.
