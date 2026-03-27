export const isCmuxEnvironment = (): boolean => {
  return !!(process.env.CMUX_WORKSPACE_ID && process.env.CMUX_SURFACE_ID);
};

export const notify = async (title: string, body: string) => {
  const isFocused = await isSurfaceFocused();

  if (isFocused) {
    return;
  }

  Bun.spawn(['cmux', 'notify', '--title', title, '--body', body], {
    stdio: ['ignore', 'ignore', 'ignore'],
  });
};

export const setStatus = (key: string, text: string) => {
  Bun.spawnSync(['cmux', 'set-status', key, text, '--icon=hammer'], {
    stdio: ['ignore', 'ignore', 'ignore'],
  });
};

export const clearStatus = (key: string) => {
  Bun.spawnSync(['cmux', 'clear-status', key], { stdio: ['ignore', 'ignore', 'ignore'] });
};

export const isSurfaceFocused = async () => {
  const proc = Bun.spawn(['cmux', 'identify', '--json'], {
    stdout: 'pipe',
    stderr: 'ignore',
    stdin: 'ignore',
  });

  try {
    const [text] = await Promise.all([new Response(proc.stdout).text(), proc.exited]);

    if (proc.exitCode !== 0) {
      return false;
    }

    const { caller, focused } = JSON.parse(text);

    const callerId = caller?.surface_ref;
    const focusedId = focused?.surface_ref;

    return typeof callerId === 'string' && callerId.length > 0 && callerId === focusedId;
  } catch {
    return false;
  }
};
