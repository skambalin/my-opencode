import type { Plugin } from '@opencode-ai/plugin';
import type { Config } from '@opencode-ai/sdk';
import { loadAgents } from './agents';
import { resolve } from 'node:path';
import { createTools, primaryTools } from './tools';
import { createSessionHooks } from './session';
import { createPromptsHooks } from './prompts';
import { createCmuxHooks } from './cmux';
import { toMerged } from 'es-toolkit';

type ConfigWithSkills = Config & {
  skills?: {
    paths?: string[];
  };
};

const pluginDir = resolve(import.meta.dir, '..');
const skillsDir = resolve(pluginDir, 'src', 'skills');

const OpenCodePlugin: Plugin = async (ctx) => {
  const promptsHooks = createPromptsHooks(ctx);
  const sessionHooks = createSessionHooks(ctx);
  const cmuxHooks = createCmuxHooks(ctx);

  return {
    tool: createTools(ctx),

    async config(baseConfig) {
      const config = baseConfig as ConfigWithSkills;
      const agents = await loadAgents();

      /**
       * Merge our agents with any existing agents in the config.
       */
      for (const [name, agent] of Object.entries(agents)) {
        config.agent ||= {};
        config.agent[name] = toMerged(config.agent[name] || {}, agent);
      }

      config.experimental = config.experimental || {};

      /**
       * Primary tools are available to the primary agents only.
       */
      config.experimental.primary_tools ||= [];
      config.experimental.primary_tools.push(...primaryTools);

      /**
       * Prepend our skills directory to the config so that our plugin's skills are loaded first.
       */
      config.skills = {
        ...config.skills,
        paths: [skillsDir].concat(config.skills?.paths || []),
      };

      await sessionHooks.config(config);
    },

    async event(input) {
      await Promise.all([sessionHooks.event(input), cmuxHooks.event(input)]);
    },

    'experimental.chat.system.transform': async (input, output) => {
      await promptsHooks.systemTransform(input, output);
    },

    'experimental.chat.messages.transform': async (input, output) => {
      await promptsHooks.messagesTransform(input, output);
    },

    'experimental.session.compacting': async (input, output) => {
      await promptsHooks.compacting(input, output);
    },
  };
};

export default OpenCodePlugin;
