import { Hooks, PluginInput } from '@opencode-ai/plugin';
import { addSessionAgentsToToolDescription, createSessionReadTool, createSessionsCreateTool } from './sessions';
import { createReviewAnnotateTool, createReviewCodeTool } from '../plannotator';

export const primaryTools = ['session_create', 'review_code', 'review_annotate', 'session_read'];

export type ToolUpdateHandlerMap = Record<string, NonNullable<Hooks['tool.definition']>>;
export const createToolUpdateHandlers = ({ client }: PluginInput): ToolUpdateHandlerMap => ({
  session_create: async (input, output) => addSessionAgentsToToolDescription(client, output),
});

export const createTools = ({ client }: PluginInput): Hooks['tool'] => ({
  session_create: createSessionsCreateTool(client),
  session_read: createSessionReadTool(client),
  review_code: createReviewCodeTool(client),
  review_annotate: createReviewAnnotateTool(client),
});
