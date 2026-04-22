import { z } from 'zod';
import type { PluginInput, ToolDefinition } from '@opencode-ai/plugin';

const SESSION_READ_DESCRIPTION = `
Read the last assistant message from an OpenCode session by its ID and return its concatenated text content as a plain string.

IMPORTANT:
- Provide the exact session ID (e.g., "ses_abc123...") of the session to read from
- Returns only text parts of the most recent assistant message; tool calls, reasoning, files, and other non-text parts are excluded
- Each call hits the SDK fresh; results are not cached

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

      if (!data) {
        throw new Error(`Session not found: ${sessionId}`);
      }

      if (data.length === 0) {
        throw new Error(`Session has no messages: ${sessionId}`);
      }

      let lastAssistant: (typeof data)[number] | undefined;
      for (const entry of data) {
        if (entry.info.role === 'assistant') {
          lastAssistant = entry;
        }
      }

      if (!lastAssistant) {
        throw new Error(`Session has no assistant messages: ${sessionId}`);
      }

      const texts = lastAssistant.parts
        .filter((part): part is Extract<typeof part, { type: 'text' }> => part.type === 'text')
        .map((part) => part.text)
        .filter((text) => text.length > 0);

      if (texts.length === 0) {
        throw new Error(`Last assistant message has no text content: ${sessionId}`);
      }

      return texts.join('\n\n');
    },
  };
};
