import type { Plugin } from '@opencode-ai/plugin';
import { loadAgents } from './agents';
import { createSessionsCreateTool } from './tools/sessions';
import { resolve } from 'node:path';
import { createTools } from './tools';

// const pluginDir = resolve(import.meta.dir, '..');

const BeadsPlugin: Plugin = async (input) => {
  // const beadsCli = await Bun.file(`${pluginDir}/docs/BEADS_CLI.md`).text();

  return {
    tool: createTools(input),

    async config(config) {
      const agents = await loadAgents();

      config.agent = { ...config.agent, ...agents };
    },

    async event({ event }) {
      // No-op for event handling
    },

    'experimental.chat.system.transform': async (input, output) => {
      // output.system.push(`<beads-cli>\n${beadsCli}\n</beads-cli>`);
    },
  };
};

export default BeadsPlugin;
