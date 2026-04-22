import matter from 'gray-matter';
import { Glob } from 'bun';
import { parse, resolve } from 'node:path';
import type { AgentConfig } from '@opencode-ai/sdk';

const PATH_REGEX = /\.\/[^\s)]+\.md/g;

const parseAgent = (rawContent: string): AgentConfig => {
  const { data, content } = matter(rawContent);

  return { ...data, prompt: content.trim() };
};

const replaceAgentVars = (agent: AgentConfig) => {
  agent.prompt = agent.prompt?.replace(PATH_REGEX, (match) => resolve(import.meta.dir, match));
};

export const loadAgents = async () => {
  const glob = new Glob('*.md');
  const paths = await Array.fromAsync(glob.scan({ cwd: import.meta.dir, absolute: true }));

  const agentEntries = await Promise.all(
    paths.map(async (path) => {
      const { name } = parse(path);
      const content = await Bun.file(path).text();
      const agent = parseAgent(content);

      replaceAgentVars(agent);

      return [name, agent] as const;
    }),
  );

  return Object.fromEntries(agentEntries);
};
