import { Hooks, PluginInput } from '@opencode-ai/plugin';
import { getSystemPrompt, getMessagePrompt, getSessionPrompt } from './prompts';

type PromptsInput = {
  sessionID?: string;
};

const createReminder = (prompts: string[]) =>
  ['<system-reminder>', '', prompts.join('\n\n---\n\n'), '</system-reminder>'].join('\n');

export const createPromptsHooks = ({ client }: PluginInput) => {
  const getSession = ({ sessionID }: PromptsInput) =>
    sessionID && client.session.get({ path: { id: sessionID } }).then((res) => res.data);

  const createSystemReminder = async (input: PromptsInput) => {
    const systemParts = await getSystemPrompt();
    const session = await getSession(input);
    const sessionParts = session ? await getSessionPrompt(session) : [];

    return createReminder([...sessionParts, ...systemParts]);
  };

  const compacting: Hooks['experimental.session.compacting'] = async (input, output) => {
    output.context.push(await createSystemReminder(input));
  };

  const systemTransform: Hooks['experimental.chat.system.transform'] = async (input, output) => {
    output.system.push(await createSystemReminder(input));
  };

  const messagesTransform: Hooks['experimental.chat.messages.transform'] = async (_input, output) => {
    const userMessage = output.messages.findLast((msg) => msg.info.role === 'user');

    if (!userMessage || userMessage.info.role !== 'user') {
      return;
    }

    const messages = await getMessagePrompt(userMessage.info);

    userMessage.parts.push({
      id: crypto.randomUUID(),
      sessionID: userMessage.info.sessionID,
      messageID: userMessage.info.id,
      type: 'text' as const,
      text: createReminder(messages),
      synthetic: true,
    });
  };

  return {
    compacting,
    systemTransform,
    messagesTransform,
  };
};
