import type { Plugin } from '@opencode-ai/plugin';
import { loadAgents } from './agents';
import { resolve } from 'node:path';

const pluginDir = resolve(import.meta.dir, '..');

const BeadsPlugin: Plugin = async () => {
  const beadsCli = await Bun.file(`${pluginDir}/docs/BEADS_CLI.md`).text();

  return {
    async config(config) {
      const agents = await loadAgents();

      config.agent = { ...config.agent, ...agents };
    },

    async event({ event }) {
      // No-op for event handling
    },

    'experimental.chat.system.transform': async (input, output) => {
      output.system.push(`<beads-cli>\n${beadsCli}\n</beads-cli>`);
    },
  };
};

export default BeadsPlugin;
