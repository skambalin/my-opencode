import { Hooks, PluginInput } from '@opencode-ai/plugin';
import { getGlobalPrompt, getSessionPrompt } from './prompts';

type PromptsInput = {
  sessionID?: string;
};

export const createPromptsHooks = ({ client }: PluginInput) => {
  const getSession = ({ sessionID }: PromptsInput) =>
    sessionID && client.session.get({ path: { id: sessionID } }).then((res) => res.data);

  const createSystemReminder = async (input: PromptsInput) => {
    const prompts = [];
    const session = await getSession(input);

    if (session) {
      prompts.push(await getSessionPrompt(session));
    }

    prompts.push(await getGlobalPrompt());

    return ['<system-reminder>', '', prompts.join('\n\n---\n\n'), '</system-reminder>'].join('\n');
  };

  const compacting: Hooks['experimental.session.compacting'] = async (input, output) => {
    output.context.push(await createSystemReminder(input));
  };

  const systemTransform: Hooks['experimental.chat.system.transform'] = async (input, output) => {
    output.system.push(await createSystemReminder(input));
  };

  return {
    compacting,
    systemTransform,
  };
};
