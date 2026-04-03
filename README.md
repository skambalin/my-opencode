# my-opencode Plugin

An OpenCode plugin that simulates a software development team through specialized AI agents, implementing an orchestration pattern where work is delegated across multiple specialized agents.

## Purpose

This plugin creates a collaborative development environment by implementing six specialized AI agents:

- **develop** (Orchestrator): Manages project-level decisions and coordinates workflow
- **implement** (Code Specialist): Executes precise implementation tasks
- **review** (Validation Specialist): Reviews and validates code changes
- **image** (Image Analyst): Analyzes images, extracts text, and describes visual content
- **qa** (QA Engineer): Verifies implementations through browser automation, API testing, and visual regression
- **team** (Team Orchestrator): Coordinates specialized development roles to deliver complex tasks

The agents work together through a delegation pattern, enabling efficient parallel development workflows.

## Features

- **Custom Agents**: Six specialized AI agents with distinct roles and responsibilities
  - `develop` - Orchestrator agent for project management and coordination
  - `implement` - Implementation agent for executing code changes
  - `review` - Review agent for validation and quality assurance
  - `image` - Image analysis agent for visual content inspection and description
  - `qa` - QA engineer for verification and testing
  - `team` - Team orchestrator for project management and coordination

- **Session Creation Tool**: `session_create` tool for parallel work management
  - Enables concurrent development sessions
  - Supports multiple agent types (assistant, build, plan, fast, develop)
  - Allows independent context and user interaction
  - Ideal for long-running tasks that shouldn't block the main conversation

- **Custom Skills**: Reusable, specialized task instructions
  - Skills provide on-demand context for specific tasks
  - Defined as markdown files with YAML frontmatter
  - Automatically discovered from `src/skills/` directory

- **Prompt Injection**: System and per-message prompt injection via OpenCode hooks
  - Session context and global rules appended to system messages
  - Per-message model-aware prompts injected into user messages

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
```

## Project Structure

```
my-opencode/
├── src/
│   ├── index.ts          # Plugin entry point
│   ├── constants.ts      # Shared constants (paths)
│   ├── agents/           # Agent definitions
│   │   ├── index.ts      # Agent loader
│   │   └── *.md          # Individual agent definitions
│   ├── tools/            # Custom tools
│   │   ├── index.ts      # Tools registry
│   │   └── sessions.ts   # Session creation tool
│   ├── session/          # Session lifecycle management
│   │   ├── index.ts      # Re-exports
│   │   ├── hooks.ts      # Session hooks (config, event, shell.env)
│   │   └── storage.ts    # Session directory management
│   ├── prompts/          # System prompt injection
│   │   ├── index.ts      # Prompt hooks (systemTransform, compacting, messagesTransform)
│   │   ├── prompts.ts    # Session, global, and message prompt builders
│   │   ├── global.md     # Global system reminder content
│   │   └── message.md    # Per-message prompt template
│   └── skills/           # Skill definitions
│       └── */SKILL.md    # Individual skill definitions
├── ARCHITECTURE.md       # Architecture documentation
├── CONTRIBUTING.md       # Contribution guidelines
├── README.md            # This file
└── package.json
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
  - `gray-matter` - Frontmatter parsing
  - `zod` - Schema validation

## License

See package.json for license information.
