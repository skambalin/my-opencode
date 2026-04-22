import type { Hooks, PluginInput } from '@opencode-ai/plugin';
import { toMerged } from 'es-toolkit';

import { loadAgents } from './loader';

export const createAgentsHooks = (_ctx: PluginInput) => {
  const config: Hooks['config'] = async (config) => {
    const agents = await loadAgents();

    config.agent ||= {};

    for (const [name, agent] of Object.entries(agents)) {
      config.agent[name] = toMerged(config.agent[name] || {}, agent);
    }
  };

  return { config };
};
