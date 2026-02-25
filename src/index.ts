import type { Plugin } from '@opencode-ai/plugin';
import type { Config } from '@opencode-ai/sdk';
import { loadAgents } from './agents';
import { resolve } from 'node:path';
import { createTools } from './tools';

type ConfigWithSkills = Config & {
  skills?: {
    paths?: string[];
  };
};

const pluginDir = resolve(import.meta.dir, '..');
const skillsDir = resolve(pluginDir, 'src', 'skills');

const OpenCodePlugin: Plugin = async (input) => {
  // Load plugin documentation

  return {
    tool: createTools(input),

    async config(config: ConfigWithSkills) {
      const agents = await loadAgents();

      /**
       * Merge our agents with any existing agents in the config.
       */
      for (const [name, agent] of Object.entries(agents)) {
        config.agent ||= {};
        config.agent[name] = { ...config.agent[name], ...agent };
      }

      /**
       * Prepend our skills directory to the config so that our plugin's skills are loaded first.
       */
      config.skills = {
        ...config.skills,
        paths: [skillsDir].concat(config.skills?.paths || []),
      };
    },

    async event({ event }) {
      // No-op for event handling
    },

    'experimental.chat.system.transform': async (input, output) => {
      // output.system.push('<plugin-doc>\n${pluginDoc}\n</plugin-doc>');
    },
  };
};

export default OpenCodePlugin;
