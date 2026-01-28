import { z } from 'zod';
import type { PluginInput, ToolDefinition } from '@opencode-ai/plugin';

type Client = PluginInput['client'];

const CREATE_SESSION_DESCRIPTION = `
Create a new, independent session for parallel work. Sessions are separate conversation threads with their own context and allow direct user interaction (unlike Task tool which returns results).

IMPORTANT: Always provide a clear, distinguishable title that describes the session's purpose (e.g., "API Implementation", "Bug Investigation #234", "DEV-123: Task details").

Call this tool when:
- Delegating work that should run in parallel without blocking the current conversation
- Work requires multiple rounds of user interaction or collaboration
- User explicitly requests a new session or separate thread
- Long-running work where user should continue the main conversation

Do NOT call this tool when:
- You need results back immediately (use Task tool instead)
- Work is simple and self-contained (do it in current session)
- Just gathering information or research (use Task tool with explore agent)
- Need tight coordination between tasks (sessions are independent)

Examples:
- "Start implementing the API while I work on UI" → USE (with title: "API Implementation")
- "Find all TypeScript errors" → DO NOT use (use Task tool)
- "Set up separate session for debugging" → USE (with title: "Debug Session")
- "Start working on task DEV-123 in parallel" → USE (with title: "DEV-123: Task Work")
`;

export const createSessionsCreateTool = (client: PluginInput['client']): ToolDefinition => {
  const argTypes = {
    title: z.string().optional().describe('The title for the new session'),
    prompt: z.string().describe('The initial instruction or task description for the new session'),
    agent: z
      .string()
      .optional()
      .describe(
        'The agent configuration to use for the new session (e.g., "general"). Defaults to the current agent or system default.',
      ),
  };

  const argsSchema = z.object(argTypes);

  return {
    description: CREATE_SESSION_DESCRIPTION,
    args: argTypes,
    execute: async ({ prompt, agent, title }: z.infer<typeof argsSchema>) => {
      const { data: session } = await client.session.create({
        body: { title },
      });

      if (!session) {
        throw new Error('Failed to create session');
      }

      client.session
        .prompt({
          path: {
            id: session.id,
          },
          body: {
            agent,
            parts: [{ type: 'text', text: prompt }],
          },
        })
        .then(() =>
          client.tui.showToast({
            body: {
              title: 'Session started',
              message: title ? `"${title}" has been started.` : 'New session has been started.',
              variant: 'success',
              duration: 4000,
            },
          }),
        )
        .catch((error) =>
          client.tui.showToast({
            body: {
              title: 'Session start failed',
              message: `${error.message}`,
              variant: 'error',
              duration: 6000,
            },
          }),
        )
        .catch(() => {});

      return `Created new session: ${session.id}`;
    },
  };
};
