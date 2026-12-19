import { create } from "zustand";

export type StatusStore = {
  sceneLoaded: boolean;
  sceneRendered: boolean;
  gameStarted: boolean;
  controlsEnabled: boolean;
  /** Nothing in the game moves and the pointer is free. */
  paused: boolean;
  /**
   * What is open over the main menu or over the paused game. `quit` asks before going back to the main menu, `upgrade` lets
   * the player choose one, and `defeat` ends the run. `victory` ends it or lets it go on, over the running game.
   */
  page: "controls" | "settings" | "quit" | "upgrade" | "defeat" | "victory" | null;
  /** Changes when the game goes back to its start. What has to start over too uses it as a `key`. */
  run: number;
  /** Where the run starts. At the tower after a defeat and with the quick start, without the way there. */
  start: "road" | "tower";
  /** The player shoots. Only while the controls are on. */
  firing: boolean;
  /** The first-person camera is inside the player, so hints attached to the model are not shown. */
  playerHidden: boolean;
  /** Shows how long frames take. */
  debug: boolean;
};

export const useStatusStore = create<StatusStore>(() => ({
  sceneLoaded: false,
  sceneRendered: false,
  gameStarted: false,
  controlsEnabled: false,
  paused: false,
  page: null,
  run: 0,
  start: "road",
  firing: false,
  playerHidden: false,
  debug: false,
}));
