export const isCmuxEnvironment = (): boolean => {
  return !!(process.env.CMUX_WORKSPACE_ID && process.env.CMUX_SURFACE_ID);
};
