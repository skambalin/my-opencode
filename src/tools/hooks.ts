import type { Hooks, PluginInput } from '@opencode-ai/plugin';

import { createTools, createToolUpdateHandlers } from './tools';

export const createToolsHooks = (ctx: PluginInput) => {
  const tool = createTools(ctx);
  const toolUpdateHandlers = createToolUpdateHandlers(ctx);

  const toolDefinition: Hooks['tool.definition'] = async (input, output) => {
    await toolUpdateHandlers[input.toolID]?.(input, output);
  };

  return { tool, toolDefinition };
};
