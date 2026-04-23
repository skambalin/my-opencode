# Contributing

Thank you for your interest in contributing to the my-opencode plugin!

## Commit Message Format

This project follows the [Conventional Commits](https://www.conventionalcommits.org/) specification.

### Format

```
<type>[optional scope]: <description>

[optional body]

[optional footer(s)]
```

### Types

- `feat`: A new feature
- `fix`: A bug fix
- `docs`: Documentation only changes
- `style`: Changes that do not affect the meaning of the code
- `refactor`: A code change that neither fixes a bug nor adds a feature
- `perf`: A code change that improves performance
- `test`: Adding missing tests or correcting existing tests
- `build`: Changes that affect the build system or external dependencies
- `ci`: Changes to CI configuration files and scripts
- `chore`: Other changes that don't modify src or test files
- `revert`: Reverts a previous commit

### Examples

```bash
feat: add new agent for task management
fix(api): resolve authentication timeout issue
docs: update installation instructions
feat(agents)!: breaking change in agent interface
```

### Breaking Changes

Indicate breaking changes by adding `!` after the type/scope or by adding `BREAKING CHANGE:` to the footer:

```bash
feat!: remove deprecated API endpoint

feat(api)!: send an email to the customer when a product is shipped

BREAKING CHANGE: use JavaScript features not available in Node 6
```

## Pull Request Guidelines

### Before Submitting

1. Ensure your commit messages follow the format above
2. Run type checks and the formatter check: `bun run check-types && bun run format:check`
3. Make sure your code is clean and well-documented

### PR Description

Include a clear description of:

- What changes you've made
- Why these changes are needed
- Any breaking changes or migration notes
- Related issues (using `#issue-number`)

### Review Process

- Maintainers will review your PR
- Address any feedback or requested changes
- Once approved, your PR will be merged

## Extension Points

### Adding New Agents

1. Create a new markdown file directly in `src/agents/` (only top-level `*.md` files are auto-discovered — files in subdirectories such as `tasks/` are not loaded as agents)
2. Add YAML frontmatter with at least `name`, `description`, and `mode` (`primary` or `subagent`); optionally include `model`, `color`, `variant`, `permission`, and `tools`
3. Write the agent's system prompt in the markdown body. You may reference other markdown files via relative paths (e.g. `./tasks/code-review.md`); the loader rewrites them to absolute paths automatically
4. The agent is auto-loaded on the next plugin initialization and deep-merged into `config.agent[name]`

### Adding New Skills

1. Create a new directory in `src/skills/` with the skill name
2. Add a `SKILL.md` file with YAML frontmatter and markdown content
3. Skills are automatically discovered and available on next plugin load

### Adding New Tools

1. Create a new tool factory in `src/tools/` (or another module that lives under `src/`)
2. Register it in the `createTools` return object in `src/tools/tools.ts`
3. If the tool should be exposed only to primary agents, add its name to the `primaryTools` array in `src/tools/tools.ts`
4. (Optional) Register a `tool.definition` handler in `createToolUpdateHandlers` (`src/tools/tools.ts`) if you need to mutate the tool's description dynamically

### Modifying Hooks

Hook wiring lives in `src/index.ts`. Each domain owns its own hook factory module:

- `src/agents/hooks.ts` — `config` hook that loads and merges agents
- `src/session/hooks.ts` — `config`, `event` hooks for session storage
- `src/prompts/index.ts` — `systemTransform`, `messagesTransform` hooks
- `src/tools/hooks.ts` — `tool`, `tool.definition` hooks
- `src/cmux/hooks.ts` — `event` hook for cmux integration

When extending behavior, add logic to the appropriate factory module rather than directly in `src/index.ts`. Remember that `config` callbacks may also mutate `config.experimental.primary_tools` and `config.skills.paths`.

Thank you for your contribution!
