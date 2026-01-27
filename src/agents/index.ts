import matter from 'gray-matter';
import { Glob } from 'bun';
import { parse } from 'node:path';
import type { AgentConfig } from '@opencode-ai/sdk';

const parseAgent = (rawContent: string): AgentConfig => {
  const { data, content } = matter(rawContent);

  return { ...data, prompt: content.trim() };
};

export const loadAgents = async () => {
  const glob = new Glob('*.md');
  const paths = await Array.fromAsync(glob.scan({ cwd: import.meta.dir, absolute: true }));

  const agentEntries = await Promise.all(
    paths.map(async (path) => {
      const { name } = parse(path);
      const content = await Bun.file(path).text();

      return [name, parseAgent(content)] as const;
    }),
  );

  return Object.fromEntries(agentEntries);
};
