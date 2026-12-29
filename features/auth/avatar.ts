export const AVATAR_COLORS: Record<string, string> = {
  cyan: "#22d3ee",
  lime: "#c8f169",
  coral: "#ff6b6b",
  yellow: "#ffe08a",
  lilac: "#d8b4fe",
};
export const avatarColor = (key: string) => AVATAR_COLORS[key] ?? AVATAR_COLORS.cyan;
