import { z } from 'zod';
import type { PluginInput, ToolDefinition } from '@opencode-ai/plugin';

const CREATE_SESSION_DESCRIPTION = `
Create independent session for parallel work. Sessions are separate threads with their own context that allow user interaction (unlike Task tool which returns results).

IMPORTANT: 
- Provide clear, distinguishable title (e.g., "API Implementation", "Bug #234", "DEV-123: Task Work")
- Review user request carefully to determine appropriate agent type

Call this tool when:
- Delegating parallel work without blocking current conversation
- Work requires multiple rounds of user interaction
- User explicitly requests new session or separate thread
- Long-running work where user should continue main conversation

Do NOT call this tool when:
- Need results back immediately (use Task tool instead)
- Work is simple and self-contained (do it in current session)
- Just gathering information (use Task tool with explore agent)
- Need tight coordination between tasks (sessions are independent)

Examples:
- "Start implementing API while I work on UI" → USE (title: "API Implementation")
- "Find all TypeScript errors" → DO NOT use (use Task tool)
- "Set up separate session for debugging" → USE (title: "Debug Session")
- "Start working on task DEV-123 in parallel" → USE (title: "DEV-123: Task Work")
- "Create a new session with Assistant to discuss weather" → USE (with title: "Weather Discussion", and agent: "assistant")
`;

export const createSessionsCreateTool = (client: PluginInput['client']): ToolDefinition => {
  const argTypes = {
    title: z.string().optional().describe('The title for the new session'),
    prompt: z.string().describe('The initial instruction or task description for the new session'),
    agent: z
      .union([
        z.literal('assistant').describe('Conversational agent for discussion and guidance'),
        z.literal('build').describe('Implementation agent for complex development tasks'),
        z.literal('plan').describe('Planning agent that designs before implementing'),
        z.literal('fast').describe('Quick implementation without analysis'),
        z.literal('develop').describe('General-purpose developer agent for coding tasks'),
        z.literal('team').describe('Team orchestrator agent for coordinating multi-role tasks'),
      ])
      .optional()
      .describe(`The agent type to use for the new session.`),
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
        .catch((err) => {
          console.error('Failed to send initial prompt to session:', err);
        });

      return `Created new session: ${session.id}`;
    },
  };
};
