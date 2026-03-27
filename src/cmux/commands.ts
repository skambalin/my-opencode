import { $, spawnSync } from 'bun';

export const isCmuxEnvironment = (): boolean => {
  return !!(process.env.CMUX_WORKSPACE_ID && process.env.CMUX_SURFACE_ID);
};

export const notify = async (title: string, body: string) => {
  const isFocused = await isSurfaceFocused();

  if (!isFocused) {
    await $`cmux notify --title ${title} --body ${body}`.quiet();
  }
};

export const setStatus = async (key: string, text: string) => {
  await $`cmux set-status ${key} ${text} --icon hammer`.quiet();
};

export const clearStatus = (key: string) => {
  spawnSync(['cmux', 'clear-status', key]);
};

export const isSurfaceFocused = async () => {
  try {
    const { caller, focused } = await $`cmux identify --json`.json();
    const callerId = caller?.surface_ref;
    const focusedId = focused?.surface_ref;

    return typeof callerId === 'string' && callerId.length > 0 && callerId === focusedId;
  } catch {
    return false;
  }
};
