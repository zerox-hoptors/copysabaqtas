/** What the board game needs from a 3D map; the maps of Kazakhstan and of the world both give it. */
export type Paint = { open: Record<string, number>; names: boolean };
export type MapOn = { pick(id: string): void; hover(id: string): void };
export type MapScene = {
  paint(p: Paint): void;
  /** The player may turn the map and choose. */ overview(): void;
  fly(id: string, done: () => void): void;
  /** Look closely. `cover` is the share of the screen that panels hide from below. */ look(id: string, cover?: number): void;
  party(id: string): void; cloud(id: string, on: boolean): void; zoom(k: number): void; dispose(): void;
  /** Nothing is drawn while the player is inside a building. */ pause(on: boolean): void;
  /** Turn to a part of the world. */ go?(part: string): void;
};
