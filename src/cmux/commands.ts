export const isCmuxEnvironment = (): boolean => {
  return !!(process.env.CMUX_WORKSPACE_ID && process.env.CMUX_SURFACE_ID);
};

export const notify = (title: string, body: string, subtitle?: string) => {
  const args = ['notify', '--title', title, '--body', body];

  if (subtitle) {
    args.push('--subtitle', subtitle);
  }

  Bun.spawn(['cmux', ...args], { stdio: ['ignore', 'ignore', 'ignore'] });
};

export const setStatus = (key: string, text: string) => {
  Bun.spawn(['cmux', 'set-status', key, text], { stdio: ['ignore', 'ignore', 'ignore'] });
};

export const clearStatus = (key: string) => {
  Bun.spawn(['cmux', 'clear-status', key], { stdio: ['ignore', 'ignore', 'ignore'] });
};
