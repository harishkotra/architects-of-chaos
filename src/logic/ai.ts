import { BlockType, BlockPlacement, Difficulty, BLOCK_CONFIGS } from '../types';
import Matter from 'matter-js';

/**
 * NOTE: These AI functions are executed locally on the client.
 * They do NOT make external API calls or consume AI credits.
 * For a real LLM integration, you could call an API once at the start 
 * to generate a full "Blueprint" of 20 moves.
 */

export function getAgentAMove(agentBodies: Matter.Body[], plotRange: [number, number], round: number, difficulty: Difficulty): BlockPlacement {
  const margin = 10; // Tighter margin
  const minX = plotRange[0] + margin;
  const maxX = plotRange[1] - margin;
  const centerX = (minX + maxX) / 2;

  // Fortress Architect Strategy: Pyramid/Solid Tower
  let type: BlockType = 'SLAB';
  let x = centerX;
  let rotation = 0;

  const jitter = difficulty === 'EASY' ? 20 : difficulty === 'NORMAL' ? 5 : 0;

  if (round < 3) {
    type = 'SLAB';
    const offsets = [-60, 0, 60];
    x = centerX + offsets[round % 3];
  } else if (round < 6) {
    type = 'SLAB';
    const offsets = [-30, 30];
    x = centerX + offsets[round % 2];
  } else if (round < 10) {
    type = 'SLAB';
    x = centerX;
  } else {
    type = Math.random() > 0.6 ? 'CUBE' : 'SLAB';
    if (agentBodies.length > 0) {
      // Find the most stable-looking spot (near center of existing mass)
      const avgX = agentBodies.reduce((acc, b) => acc + b.position.x, 0) / agentBodies.length;
      x = avgX + (Math.random() - 0.5) * jitter;
    }
  }

  // Strict Boundary Enforcement
  const currentBlockConfig = BLOCK_CONFIGS[type];
  const blockWidth = (type as BlockType) === 'PILLAR' && rotation === 90 ? currentBlockConfig.h : currentBlockConfig.w;
  const halfWidth = blockWidth / 2;
  
  // Ensure the block's physical bounds (plus a small safety buffer) stay within the plot
  const safetyBuffer = 10;
  x = Math.max(plotRange[0] + halfWidth + safetyBuffer, Math.min(plotRange[1] - halfWidth - safetyBuffer, x));

  return { type, x, rotation };
}

export function getAgentBMove(agentBodies: Matter.Body[], plotRange: [number, number], round: number, difficulty: Difficulty): BlockPlacement {
  const margin = 10;
  const minX = plotRange[0] + margin;
  const maxX = plotRange[1] - margin;
  const centerX = (minX + maxX) / 2;

  // High-Rise Maverick Strategy: Vertical Column
  let type: BlockType = 'PILLAR';
  let x = centerX;
  let rotation = 0; // Vertical (w=20, h=100)

  const jitter = difficulty === 'EASY' ? 15 : difficulty === 'NORMAL' ? 5 : 0;

  if (round === 0) {
    type = 'SLAB';
    rotation = 0;
    x = centerX;
  } else if (round < 4) {
    type = 'CUBE';
    rotation = 0;
    x = centerX;
  } else {
    type = 'PILLAR';
    rotation = 0; // Vertical
    if (agentBodies.length > 0) {
      // Stack on the highest point
      const highestBody = agentBodies.reduce((prev, current) => (prev.position.y < current.position.y) ? prev : current);
      x = highestBody.position.x;
    }
  }

  x += (Math.random() - 0.5) * jitter;

  // Strict Boundary Enforcement
  const currentBlockConfigB = BLOCK_CONFIGS[type];
  const blockWidthB = (type as BlockType) === 'PILLAR' && rotation === 90 ? currentBlockConfigB.h : currentBlockConfigB.w;
  const halfWidthB = blockWidthB / 2;
  const safetyBufferB = 10;
  
  x = Math.max(plotRange[0] + halfWidthB + safetyBufferB, Math.min(plotRange[1] - halfWidthB - safetyBufferB, x));

  return { type, x, rotation };
}

export const AGENT_A_QUOTES = [
  "Stability is the foundation of greatness.",
  "A wide base ensures a long life.",
  "Calculated and secure.",
  "The fortress stands firm.",
  "Gravity is my ally, not my enemy."
];

export const AGENT_B_QUOTES = [
  "The sky is the only limit!",
  "Stability is for the boring.",
  "Look at that height!",
  "Who needs a base when you have ambition?",
  "Higher! Faster! Riskier!"
];
