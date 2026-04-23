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
- "Delegate the task to engineering team" → USE (agent: "team", title: "Engineering Task")
- "Create a new session with Assistant to discuss weather" → USE (with title: "Weather Discussion", and agent: "assistant")
`;

export const createSessionsCreateTool = (client: PluginInput['client']): ToolDefinition => {
  const argTypes = {
    title: z.string().optional().describe('The title for the new session'),
    prompt: z.string().describe('The initial instruction or task description for the new session'),
    agent: z.string().optional().describe('The agent type to use for the new session.'),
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

      return `Created new session: ${session.id}. Use session_read tool with this ID to check the assistant's response.`;
    },
  };
};

const SESSION_READ_DESCRIPTION = `
Read the last assistant message from an OpenCode session by its ID and return its concatenated text content as a plain string.

IMPORTANT:
- Provide the exact session ID (e.g., "ses_abc123...") of the session to read from
- Returns only text parts of the most recent assistant message; tool calls, reasoning, files, and other non-text parts are excluded
- Each call hits the SDK fresh; results are not cached
- Returns a "still working" message if the agent has not finished its current turn; call again later

Call this tool when:
- Inspecting the latest assistant reply from a session created via session_create
- Collecting the result of delegated work in a parallel session
- Verifying what an assistant said in another session before acting on it
- Composing the prior assistant text into a follow-up prompt or summary

Do NOT call this tool when:
- You need the full message history (this tool returns only the last assistant message)
- You need user messages, tool outputs, reasoning, or non-text parts
- You need message metadata (id, timestamps) — only the text content is returned
- Reading messages from the current session (use the regular conversation context)

Examples:
- "Check what the API Implementation session produced" → USE (sessionId: "ses_...")
- "Get the latest answer from the Debug Session" → USE (sessionId: "ses_...")
- "Summarize the full conversation in session X" → DO NOT use (only last assistant message is returned)
- "Read the user's last message in session X" → DO NOT use (only assistant messages are read)
`;

export const createSessionReadTool = (client: PluginInput['client']): ToolDefinition => {
  const argTypes = {
    sessionId: z.string().describe('The ID of the session to read the last assistant message from'),
  };

  const argsSchema = z.object(argTypes);

  return {
    description: SESSION_READ_DESCRIPTION,
    args: argTypes,
    execute: async ({ sessionId }: z.infer<typeof argsSchema>) => {
      let response: Awaited<ReturnType<typeof client.session.messages>>;

      try {
        response = await client.session.messages({ path: { id: sessionId } });
      } catch {
        throw new Error(`Session not found: ${sessionId}`);
      }

      const { data } = response;

      if (!data?.length) {
        throw new Error(`Session has no messages: ${sessionId}`);
      }

      const lastEntry = data[data.length - 1];

      if (lastEntry.info.role === 'user' || lastEntry.info.time.completed == null) {
        return `Agent is still working in session ${sessionId}. Try again later.`;
      }

      const texts = lastEntry.parts
        .filter((part) => part.type === 'text')
        .map((part) => part.text)
        .filter(Boolean);

      if (!texts.length) {
        throw new Error(`Last assistant message has no text content: ${sessionId}`);
      }

      return texts.join('\n\n');
    },
  };
};

const HANDOFF_SESSION_DESCRIPTION = `
Create a new session via TUI and populate the prompt input for user review. This tool does NOT automatically send the prompt — the user reviews and submits it manually.

Call this tool when:
- Handing off work to a new session where user should review the prompt before sending
- Creating a session with a pre-filled prompt for user to edit and submit

Do NOT call this tool when:
- Need the prompt sent immediately
- Need results back immediately (use Task tool instead)

Examples:
- "Hand off API implementation to a new session"
- "Hand off the research to a new session"
`;

export const createHandoffSessionTool = (client: PluginInput['client']): ToolDefinition => {
  const argTypes = {
    prompt: z.string().describe('The prompt to populate in the new session input for user review'),
  };

  const argsSchema = z.object(argTypes);

  return {
    description: HANDOFF_SESSION_DESCRIPTION,
    args: argTypes,
    execute: async ({ prompt }: z.infer<typeof argsSchema>) => {
      await client.tui.executeCommand({ body: { command: 'session_new' } });
      await new Promise((r) => setTimeout(r, 150));
      await client.tui.appendPrompt({ body: { text: prompt } });

      return 'Handoff prompt created in new session. Review and edit before sending.';
    },
  };
};

/**
 * Fetches the list of available agents and appends it to the session tool description.
 */
export const addSessionAgentsToToolDescription = async (client: PluginInput['client'], output: any) => {
  const { data: agents = [] } = await client.app.agents();

  /**
   * Special agents that are used internally byt OpenCode and should not be exposed to users in the tool description.
   */
  const specialAgents = ['compaction', 'summary', 'title'];

  /**
   * Agents list with name and description.
   */
  const agentList = agents
    .filter((agent) => agent.mode !== 'subagent' && !specialAgents.includes(agent.name))
    .map((agent) => `- ${agent.name}: ${agent.description ?? 'No description'}`)
    .join('\n');

  output.description += `\n\nAvailable agents:\n\n${agentList}`;
};
