export type BlockType = 'SLAB' | 'PILLAR' | 'CUBE';

export const BLOCK_CONFIGS = {
  SLAB: { w: 120, h: 20, mass: 5 },
  PILLAR: { w: 20, h: 100, mass: 3 },
  CUBE: { w: 50, h: 50, mass: 4 },
};

export interface BlockPlacement {
  type: BlockType;
  x: number;
  rotation: number; // in degrees: 0, 45, 90
}

export interface AgentState {
  id: 'A' | 'B';
  name: string;
  color: string;
  plotRange: [number, number];
  height: number;
  stability: number;
  trashTalk: string;
  blocksPlaced: number;
}

export type Difficulty = 'EASY' | 'NORMAL' | 'HARD';

export interface GameState {
  round: number;
  phase: 'WAITING' | 'AGENT_A_TURN' | 'AGENT_B_TURN' | 'SETTLING' | 'STORM' | 'FINISHED';
  winner: string | null;
  winnerReason: string | null;
  slowMo: boolean;
  isPaused: boolean;
  difficulty: Difficulty;
  isEarthquake: boolean;
  isSlippery: boolean;
  allowSlowMo: boolean;
}
