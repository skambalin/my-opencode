import type { Plugin } from '@opencode-ai/plugin';
import { loadAgents } from './agents';

const BeadsPlugin: Plugin = async ({ directory }) => {
  const beadsInstructions = await Bun.file(`${directory}/BEADS.md`).text();

  return {
    async config(config) {
      const agents = await loadAgents();
      config.agent = { ...config.agent, ...agents };
    },

    async event({ event }) {
      // No-op for event handling
    },

    'experimental.chat.system.transform': async (input, output) => {
      output.system.push(beadsInstructions);
    },
  };
};

export default BeadsPlugin;
