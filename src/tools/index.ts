import type { PluginInput, ToolDefinition } from '@opencode-ai/plugin';
import { createSessionsCreateTool } from './sessions';

export const createTools = (input: PluginInput): Record<string, ToolDefinition> => ({
  session_create: createSessionsCreateTool(input.client),
});
