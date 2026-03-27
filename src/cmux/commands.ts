export const notify = (title: string, body: string, subtitle?: string) => {
  try {
    const args = ['notify', '--title', title, '--body', body];
    if (subtitle) {
      args.push('--subtitle', subtitle);
    }
    Bun.spawn(['cmux', ...args], { stdio: ['ignore', 'ignore', 'ignore'] });
  } catch {
    // silently ignore errors
  }
};

export const setStatus = (key: string, text: string) => {
  try {
    Bun.spawn(['cmux', 'set-status', key, text], { stdio: ['ignore', 'ignore', 'ignore'] });
  } catch {
    // silently ignore errors
  }
};

export const clearStatus = (key: string) => {
  try {
    Bun.spawn(['cmux', 'clear-status', key], { stdio: ['ignore', 'ignore', 'ignore'] });
  } catch {
    // silently ignore errors
  }
};
