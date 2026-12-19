/** What the player can make better. Starts at the first of the `values`, and each upgrade goes on to the next. */
export const UPGRADES = {
  /** Shots per second. */
  fireRate: { title: "Fire Rate", effect: "Faster shots", unit: "per second", values: [8, 10, 12, 14] },
  /** What a shot takes, in points of `Health`. */
  damage: { title: "Damage", effect: "Stronger shots", unit: "per hit", values: [10, 14, 20, 28] },
  /** From the end of a dash until the player can dash again. */
  dash: { title: "Dash", effect: "Shorter recharge", unit: "seconds", values: [2, 1.5, 1.1, 0.8] },
};

export type UpgradeName = keyof typeof UPGRADES;
