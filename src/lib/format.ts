export const playTimeText = (g: { minPlayMinutes: number; maxPlayMinutes: number }) =>
  g.minPlayMinutes === g.maxPlayMinutes ? `${g.minPlayMinutes}` : `${g.minPlayMinutes}–${g.maxPlayMinutes}`;
export const playTimeLabel = (g: { minPlayMinutes: number; maxPlayMinutes: number }) =>
  g.minPlayMinutes === g.maxPlayMinutes ? `${g.minPlayMinutes} minutes` : `${g.minPlayMinutes} to ${g.maxPlayMinutes} minutes`;