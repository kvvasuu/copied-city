export type UpgradeName = "fireRate" | "damage" | "dash" | "dashReset" | "chainReaction" | "piercing";

interface Upgrade {
  title: string;
  effect: string;
  /** What the values count. */
  unit?: string;
  /** Goes on from the `effect`, for an upgrade that changes how the game works. */
  more?: string;
  /** Starts at the first one, and each upgrade goes on to the next. */
  values: number[];
}

/** What the player can make better. */
export const UPGRADES: Record<UpgradeName, Upgrade> = {
  /** Shots per second. */
  fireRate: { title: "Fire Rate", effect: "Faster shots", unit: "per second", values: [8, 10, 12, 14] },
  /** What a shot takes, in points of `Health`. */
  damage: { title: "Damage", effect: "Stronger shots", unit: "per hit", values: [10, 14, 20, 28] },
  /** From the end of a dash until the player can dash again. */
  dash: { title: "Dash", effect: "Shorter recharge", unit: "seconds", values: [2, 1.5, 1.1, 0.8] },
  /** Whether the player can dash again right after a ram. Only once in a row from something sturdy. */
  dashReset: { title: "Dash Reset", effect: "A ram recharges the dash", more: "right away", values: [0, 1] },
  /** How far something that the player destroys takes others with it, in meters. */
  chainReaction: {
    title: "Chain Reaction",
    effect: "Each kill blows up",
    more: "and takes others with it",
    values: [0, 3],
  },
  /** Whether shots go on after a hit. */
  piercing: {
    title: "Piercing Shots",
    effect: "Shots fly through enemies",
    more: "and hit the next ones",
    values: [0, 1],
  },
};

/** How many of them the player can choose from at once. */
export const CHOICES = 3;
