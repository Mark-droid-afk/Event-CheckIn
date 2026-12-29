/** 10 points for every event attended. Badges unlock at fixed steps. */
export const points = (attended: number) => attended * 10;
const BADGES: [number, string][] = [
  [1, "First check-in"],
  [3, "Regular"],
  [5, "Dedicated"],
  [10, "Campus pillar"],
  [20, "Legend"],
];
export const badges = (attended: number) => BADGES.map(([need, name]) => ({ name, need, earned: attended >= need }));
