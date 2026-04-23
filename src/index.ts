import type { Plugin } from '@opencode-ai/plugin';
import type { Config } from '@opencode-ai/sdk';
import { createAgentsHooks } from './agents';
import { resolve } from 'node:path';
import { createToolsHooks, primaryTools } from './tools';
import { createSessionHooks } from './session';
import { createPromptsHooks } from './prompts';
import { createCmuxHooks } from './cmux';

type ConfigWithSkills = Config & {
  skills?: {
    paths?: string[];
  };
};

const pluginDir = resolve(import.meta.dir, '..');
const skillsDir = resolve(pluginDir, 'src', 'skills');

const OpenCodePlugin: Plugin = async (ctx) => {
  const promptsHooks = createPromptsHooks(ctx);
  const agentsHooks = createAgentsHooks(ctx);
  const sessionHooks = createSessionHooks(ctx);
  const cmuxHooks = createCmuxHooks(ctx);
  const { tool, ...toolsHooks } = createToolsHooks(ctx);

  return {
    tool,

    async config(baseConfig) {
      const config = baseConfig as ConfigWithSkills;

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

      await agentsHooks.config(config);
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

    'tool.definition': async (input, output) => {
      await toolsHooks.toolDefinition(input, output);
    },
  };
};

export default OpenCodePlugin;
