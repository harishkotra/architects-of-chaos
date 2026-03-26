import React, { useEffect, useRef, useState } from 'react';
import Matter from 'matter-js';
import { GameState, AgentState, BlockType, BlockPlacement, BLOCK_CONFIGS } from '../types';
import { getAgentAMove, getAgentBMove, AGENT_A_QUOTES, AGENT_B_QUOTES } from '../logic/ai';
import { cn } from '../lib/utils';
import { Wind, Trophy, RefreshCw, Activity, ArrowUp, Pause, Play, Settings, Zap, Droplets } from 'lucide-react';

const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
const GROUND_HEIGHT = 50;
const PLOT_WIDTH = CANVAS_WIDTH / 2;

const GameCanvas: React.FC = () => {
  const sceneRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Matter.Engine>(Matter.Engine.create());
  const renderRef = useRef<Matter.Render | null>(null);
  const runnerRef = useRef<Matter.Runner | null>(null);
  const groundRef = useRef<Matter.Body | null>(null);

  const [gameState, setGameState] = useState<GameState>({
    round: 0,
    phase: 'WAITING',
    winner: null,
    winnerReason: null,
    slowMo: false,
    isPaused: false,
    difficulty: 'NORMAL',
    isEarthquake: false,
    isSlippery: false,
    allowSlowMo: true,
  });

  const [agentA, setAgentA] = useState<AgentState>({
    id: 'A',
    name: 'Fortress Architect',
    color: '#00f2ff', // Neon Blue
    plotRange: [0, PLOT_WIDTH],
    height: 0,
    stability: 100,
    trashTalk: 'Ready to build.',
    blocksPlaced: 0,
  });

  const [agentB, setAgentB] = useState<AgentState>({
    id: 'B',
    name: 'High-Rise Maverick',
    color: '#ff8c00', // Neon Orange
    plotRange: [PLOT_WIDTH, CANVAS_WIDTH],
    height: 0,
    stability: 100,
    trashTalk: 'Let\'s touch the stars!',
    blocksPlaced: 0,
  });

  const agentARef = useRef(agentA);
  const agentBRef = useRef(agentB);

  useEffect(() => {
    agentARef.current = agentA;
  }, [agentA]);

  useEffect(() => {
    agentBRef.current = agentB;
  }, [agentB]);

  const [ghostBlock, setGhostBlock] = useState<BlockPlacement | null>(null);

  // Initialize Physics Engine
  useEffect(() => {
    if (!sceneRef.current) return;

    const engine = engineRef.current;
    const world = engine.world;

    // Increase iterations for better collision stability
    engine.positionIterations = 10;
    engine.velocityIterations = 10;

    const render = Matter.Render.create({
      element: sceneRef.current,
      engine: engine,
      options: {
        width: CANVAS_WIDTH,
        height: CANVAS_HEIGHT,
        wireframes: false,
        background: 'transparent',
      },
    });
    renderRef.current = render;

    // Ground
    const ground = Matter.Bodies.rectangle(
      CANVAS_WIDTH / 2,
      CANVAS_HEIGHT - GROUND_HEIGHT / 2,
      CANVAS_WIDTH,
      GROUND_HEIGHT,
      { isStatic: true, friction: 0.8, render: { fillStyle: '#1a1a2e' } }
    );
    groundRef.current = ground;

    // Walls
    const leftWall = Matter.Bodies.rectangle(-10, CANVAS_HEIGHT / 2, 20, CANVAS_HEIGHT, { isStatic: true });
    const rightWall = Matter.Bodies.rectangle(CANVAS_WIDTH + 10, CANVAS_HEIGHT / 2, 20, CANVAS_HEIGHT, { isStatic: true });
    
    // Center Barrier (Invisible but physical)
    const centerBarrier = Matter.Bodies.rectangle(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, 20, CANVAS_HEIGHT, { 
      isStatic: true,
      render: { visible: false } 
    });

    Matter.Composite.add(world, [ground, leftWall, rightWall, centerBarrier]);

    const runner = Matter.Runner.create();
    runnerRef.current = runner;
    Matter.Runner.run(runner, engine);
    Matter.Render.run(render);

    // Grid lines drawing
    const canvas = render.canvas;
    const context = canvas.getContext('2d');
    if (context) {
      Matter.Events.on(render, 'afterRender', () => {
        context.strokeStyle = 'rgba(255, 255, 255, 0.05)';
        context.lineWidth = 1;
        for (let x = 0; x < CANVAS_WIDTH; x += 40) {
          context.beginPath();
          context.moveTo(x, 0);
          context.lineTo(x, CANVAS_HEIGHT);
          context.stroke();
        }
        for (let y = 0; y < CANVAS_HEIGHT; y += 40) {
          context.beginPath();
          context.moveTo(0, y);
          context.lineTo(CANVAS_WIDTH, y);
          context.stroke();
        }

        // Plot Divider
        context.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        context.setLineDash([10, 10]);
        context.beginPath();
        context.moveTo(CANVAS_WIDTH / 2, 0);
        context.lineTo(CANVAS_WIDTH / 2, CANVAS_HEIGHT - GROUND_HEIGHT);
        context.stroke();
        context.setLineDash([]);
      });
    }

    return () => {
      Matter.Render.stop(render);
      Matter.Runner.stop(runner);
      Matter.Engine.clear(engine);
      render.canvas.remove();
    };
  }, []);

  // Game Loop Logic
  useEffect(() => {
    if (gameState.isPaused) return;

    let timeout: NodeJS.Timeout;

    const runTurn = async () => {
      if (gameState.phase === 'WAITING') {
        setGameState(prev => ({ ...prev, phase: 'AGENT_A_TURN' }));
        return;
      }

      if (gameState.round >= 20 && gameState.phase !== 'STORM' && gameState.phase !== 'FINISHED') {
        setGameState(prev => ({ ...prev, phase: 'STORM' }));
        return;
      }

      if (gameState.phase === 'AGENT_A_TURN') {
        const bodies = Matter.Composite.allBodies(engineRef.current.world);
        const agentBodies = bodies.filter(b => b.position.x >= agentA.plotRange[0] && b.position.x <= agentA.plotRange[1] && !b.isStatic);
        const move = getAgentAMove(agentBodies, agentA.plotRange, gameState.round, gameState.difficulty);
        setGhostBlock(move);
        setAgentA(prev => ({ ...prev, trashTalk: AGENT_A_QUOTES[Math.floor(Math.random() * AGENT_A_QUOTES.length)] }));
        
        timeout = setTimeout(() => {
          spawnBlock(move, agentA.color, 'A');
          setGhostBlock(null);
          setAgentA(prev => ({ ...prev, blocksPlaced: prev.blocksPlaced + 1 }));
          setGameState(prev => ({ ...prev, phase: 'SETTLING' }));
        }, 500);
      } else if (gameState.phase === 'AGENT_B_TURN') {
        const bodies = Matter.Composite.allBodies(engineRef.current.world);
        const agentBodies = bodies.filter(b => b.position.x >= agentB.plotRange[0] && b.position.x <= agentB.plotRange[1] && !b.isStatic);
        const move = getAgentBMove(agentBodies, agentB.plotRange, gameState.round, gameState.difficulty);
        setGhostBlock(move);
        setAgentB(prev => ({ ...prev, trashTalk: AGENT_B_QUOTES[Math.floor(Math.random() * AGENT_B_QUOTES.length)] }));

        timeout = setTimeout(() => {
          spawnBlock(move, agentB.color, 'B');
          setGhostBlock(null);
          setAgentB(prev => ({ ...prev, blocksPlaced: prev.blocksPlaced + 1 }));
          setGameState(prev => ({ ...prev, phase: 'SETTLING' }));
        }, 500);
      } else if (gameState.phase === 'SETTLING') {
        // Chance for Earthquake based on difficulty
        const earthquakeChance = gameState.difficulty === 'EASY' ? 0.05 : gameState.difficulty === 'NORMAL' ? 0.15 : 0.3;
        if (Math.random() < earthquakeChance && !gameState.isEarthquake) {
          triggerEarthquake();
        }

        // Chance for Slippery Ground based on difficulty
        const slipperyChance = gameState.difficulty === 'EASY' ? 0.05 : gameState.difficulty === 'NORMAL' ? 0.15 : 0.3;
        if (Math.random() < slipperyChance && !gameState.isSlippery) {
          triggerSlipperyGround();
        }

        timeout = setTimeout(() => {
          setGameState(prev => {
            if (prev.phase === 'SETTLING') {
              const nextPhase = agentA.blocksPlaced > agentB.blocksPlaced ? 'AGENT_B_TURN' : 'AGENT_A_TURN';
              const nextRound = nextPhase === 'AGENT_A_TURN' ? prev.round + 1 : prev.round;
              return { ...prev, phase: nextPhase, round: nextRound };
            }
            return prev;
          });
        }, 1000);
      } else if (gameState.phase === 'STORM') {
        startStorm();
        timeout = setTimeout(() => {
          calculateWinner();
        }, 5000);
      }
    };

    runTurn();
    return () => clearTimeout(timeout);
  }, [gameState.phase, gameState.round, gameState.isPaused, gameState.difficulty]);

  // Update Metrics
  useEffect(() => {
    const interval = setInterval(() => {
      const bodies = Matter.Composite.allBodies(engineRef.current.world);
      
      const updateAgentMetrics = (agent: AgentState) => {
        const agentBodies = bodies.filter(b => b.plugin?.agentId === agent.id && !b.isStatic);
        if (agentBodies.length === 0) return { height: 0, stability: 100 };

        const groundY = CANVAS_HEIGHT - GROUND_HEIGHT;
        let maxHeight = 0;
        let totalVelocity = 0;
        let minX = Infinity;
        let maxX = -Infinity;
        let totalMass = 0;
        let weightedX = 0;

        // Find ground body
        const ground = bodies.find(b => b.isStatic && b.position.y > CANVAS_HEIGHT - GROUND_HEIGHT);

        agentBodies.forEach(b => {
          // Check if touching ground
          const isTouchingGround = ground ? Matter.Query.collides(b, [ground]).length > 0 : false;
          
          if (!isTouchingGround) {
            const topY = b.position.y - (b.bounds.max.y - b.bounds.min.y) / 2;
            const height = Math.max(0, groundY - topY);
            if (height > maxHeight) maxHeight = height;
          }
          
          totalVelocity += Math.abs(b.velocity.x) + Math.abs(b.velocity.y);
          
          // For stability calculation
          if (b.position.x < minX) minX = b.position.x;
          if (b.position.x > maxX) maxX = b.position.x;
          totalMass += b.mass;
          weightedX += b.position.x * b.mass;
        });

        // Stability refined:
        // 1. Velocity (Moving = unstable)
        // 2. Center of Mass Offset (Leaning = unstable)
        // 3. Aspect Ratio (Wide pile = less "architectural" stability)
        
        const centerOfMassX = weightedX / totalMass;
        const baseCenter = (minX + maxX) / 2;
        const leanFactor = Math.abs(centerOfMassX - baseCenter) / 50; // Higher = more lean
        
        const width = maxX - minX;
        const aspectFactor = maxHeight > 0 ? (width / maxHeight) / 4 : 0; // Higher = more "pile-like"

        const velocityStability = Math.max(0, 100 - (totalVelocity * 30));
        const structuralStability = Math.max(0, 100 - (leanFactor * 40) - (aspectFactor * 20));
        
        const stability = Math.round((velocityStability * 0.4) + (structuralStability * 0.6));
        
        // Slow Mo trigger
        if (totalVelocity > 5 && !gameState.slowMo && gameState.phase !== 'STORM' && gameState.allowSlowMo) {
          setGameState(prev => ({ ...prev, slowMo: true }));
          engineRef.current.timing.timeScale = 0.3;
          setTimeout(() => {
            setGameState(prev => ({ ...prev, slowMo: false }));
            engineRef.current.timing.timeScale = 1;
          }, 2000);
        }

        return { height: Math.round(maxHeight), stability: Math.max(0, Math.min(100, stability)) };
      };

      const metricsA = updateAgentMetrics(agentA);
      const metricsB = updateAgentMetrics(agentB);

      setAgentA(prev => ({ ...prev, ...metricsA }));
      setAgentB(prev => ({ ...prev, ...metricsB }));
    }, 100);

    return () => clearInterval(interval);
  }, [agentA.plotRange, agentB.plotRange, gameState.slowMo, gameState.phase]);

  // Handle Slippery Ground
  useEffect(() => {
    if (groundRef.current) {
      const friction = gameState.isSlippery ? 0.1 : 0.8;
      groundRef.current.friction = friction;
      if (groundRef.current.render) {
        groundRef.current.render.fillStyle = gameState.isSlippery ? '#3b82f6' : '#1a1a2e';
      }
    }
  }, [gameState.isSlippery]);

  const triggerEarthquake = () => {
    setGameState(prev => ({ ...prev, isEarthquake: true }));
    const bodies = Matter.Composite.allBodies(engineRef.current.world);
    
    // Intensity scales with difficulty
    const forceMagnitude = gameState.difficulty === 'EASY' ? 0.02 : gameState.difficulty === 'NORMAL' ? 0.05 : 0.08;
    // Duration scales with difficulty
    const duration = gameState.difficulty === 'EASY' ? 300 : gameState.difficulty === 'NORMAL' ? 600 : 1000;

    const quakeInterval = setInterval(() => {
      bodies.forEach(body => {
        if (!body.isStatic) {
          Matter.Body.applyForce(body, body.position, { 
            x: (Math.random() - 0.5) * forceMagnitude * 0.3, 
            y: -Math.random() * forceMagnitude 
          });
        }
      });
    }, 100);

    setTimeout(() => {
      clearInterval(quakeInterval);
      setGameState(prev => ({ ...prev, isEarthquake: false }));
    }, duration);
  };

  const triggerSlipperyGround = () => {
    setGameState(prev => ({ ...prev, isSlippery: true }));
    // Duration scales with difficulty
    const duration = gameState.difficulty === 'EASY' ? 2000 : gameState.difficulty === 'NORMAL' ? 4000 : 7000;

    setTimeout(() => {
      setGameState(prev => ({ ...prev, isSlippery: false }));
    }, duration);
  };

  const spawnBlock = (placement: BlockPlacement, color: string, agentId: 'A' | 'B') => {
    const config = BLOCK_CONFIGS[placement.type];
    
    // Refined physics: slight variations in friction and restitution
    const frictionVar = 0.7 + Math.random() * 0.2; // 0.7 to 0.9
    const restitutionVar = 0.05 + Math.random() * 0.15; // 0.05 to 0.2
    
    const block = Matter.Bodies.rectangle(
      placement.x,
      -100, // Drop from top
      config.w,
      config.h,
      {
        angle: (placement.rotation * Math.PI) / 180,
        render: {
          fillStyle: color,
          strokeStyle: '#fff',
          lineWidth: 2,
        },
        friction: frictionVar,
        restitution: restitutionVar,
        density: 0.001 * (0.9 + Math.random() * 0.2), // Slight density variation
        plugin: { agentId }
      }
    );
    Matter.Composite.add(engineRef.current.world, block);
  };

  const startStorm = () => {
    const bodies = Matter.Composite.allBodies(engineRef.current.world);
    
    // Environmental challenge: storm force depends on difficulty
    const baseForce = gameState.difficulty === 'EASY' ? 0.003 : gameState.difficulty === 'NORMAL' ? 0.005 : 0.008;
    
    const stormInterval = setInterval(() => {
      if (gameState.isPaused) return;
      
      bodies.forEach(body => {
        if (!body.isStatic) {
          Matter.Body.applyForce(body, body.position, { x: baseForce, y: 0 });
        }
      });
    }, 100);
    setTimeout(() => clearInterval(stormInterval), 5000);
  };

  const calculateWinner = () => {
    const finalA = agentARef.current;
    const finalB = agentBRef.current;

    setGameState(prev => {
      let winner = 'Draw';
      let winnerReason = 'It was a perfectly matched contest!';

      // Primary: Height (with a small margin)
      const heightDiff = Math.abs(finalA.height - finalB.height);
      const stabilityDiff = Math.abs(finalA.stability - finalB.stability);

      if (heightDiff > 15) { // Increased margin to 15px for clearer height victory
        if (finalA.height > finalB.height) {
          winner = finalA.name;
          winnerReason = `Superior height reached: ${finalA.height}m vs ${finalB.height}m`;
        } else {
          winner = finalB.name;
          winnerReason = `Superior height reached: ${finalB.height}m vs ${finalA.height}m`;
        }
      } else if (stabilityDiff > 5) {
        // Tie-breaker: Stability
        if (finalA.stability > finalB.stability) {
          winner = finalA.name;
          winnerReason = `Better structural integrity: ${finalA.stability}% vs ${finalB.stability}%`;
        } else {
          winner = finalB.name;
          winnerReason = `Better structural integrity: ${finalB.stability}% vs ${finalA.stability}%`;
        }
      } else {
        // Absolute tie
        winner = 'Draw';
        winnerReason = 'Both structures are equally impressive in height and stability!';
      }

      return { ...prev, phase: 'FINISHED', winner, winnerReason };
    });
  };

  const togglePause = () => {
    setGameState(prev => {
      const newPaused = !prev.isPaused;
      if (runnerRef.current) {
        runnerRef.current.enabled = !newPaused;
      }
      return { ...prev, isPaused: newPaused };
    });
  };

  const setDifficulty = (diff: 'EASY' | 'NORMAL' | 'HARD') => {
    resetGame();
    setGameState(prev => ({ ...prev, difficulty: diff }));
  };

  const resetGame = () => {
    const world = engineRef.current.world;
    const bodies = Matter.Composite.allBodies(world);
    bodies.forEach(body => {
      if (!body.isStatic) Matter.Composite.remove(world, body);
    });
    
    setGameState({
      round: 0,
      phase: 'WAITING',
      winner: null,
      winnerReason: null,
      slowMo: false,
      isPaused: false,
      difficulty: gameState.difficulty,
      isEarthquake: false,
      isSlippery: false,
      allowSlowMo: gameState.allowSlowMo,
    });
    if (runnerRef.current) runnerRef.current.enabled = true;
    setAgentA(prev => ({ ...prev, height: 0, stability: 100, blocksPlaced: 0, trashTalk: 'Ready to build.' }));
    setAgentB(prev => ({ ...prev, height: 0, stability: 100, blocksPlaced: 0, trashTalk: 'Let\'s touch the stars!' }));
  };

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center bg-[#0a0a1a] overflow-hidden font-mono text-white">
      {/* Blueprint Background Effect */}
      <div className="absolute inset-0 pointer-events-none opacity-20" 
           style={{ backgroundImage: 'radial-gradient(#444 1px, transparent 1px)', backgroundSize: '20px 20px' }} />

      {/* Header UI */}
      <div className="absolute top-0 left-0 w-full p-6 flex justify-between items-start z-10">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2 text-2xl font-bold tracking-tighter" style={{ color: agentA.color }}>
            <ArrowUp className="w-6 h-6" /> {agentA.name}
          </div>
          <div className="bg-black/40 p-3 rounded border border-white/10 backdrop-blur-sm max-w-xs">
            <p className="text-xs text-white/50 uppercase mb-1">Architect's Log</p>
            <p className="italic text-sm">"{agentA.trashTalk}"</p>
          </div>
          <div className="flex gap-4 mt-2">
            <div className="flex flex-col">
              <span className="text-[10px] uppercase text-white/40">Height</span>
              <span className="text-xl font-bold">{agentA.height}m</span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] uppercase text-white/40">Stability</span>
              <StabilityGauge stability={agentA.stability} color={agentA.color} />
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center gap-2">
          <div className="text-4xl font-black tracking-widest italic text-white/20">ARCHITECTS OF CHAOS</div>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-4 bg-white/5 px-6 py-2 rounded-full border border-white/10">
              <div className="flex flex-col items-center">
                <span className="text-[10px] uppercase text-white/40">Round</span>
                <span className="text-2xl font-bold">{Math.min(gameState.round + 1, 20)}/20</span>
              </div>
              <div className="h-8 w-px bg-white/10" />
              <div className="flex flex-col items-center min-w-[120px]">
                <span className="text-[10px] uppercase text-white/40">Phase</span>
                <span className={cn(
                  "text-sm font-bold px-2 py-0.5 rounded",
                  gameState.phase === 'STORM' ? "bg-red-500 text-white animate-pulse" : "text-white/80"
                )}>
                  {gameState.phase.replace('_', ' ')}
                </span>
              </div>
            </div>

            <button 
              onClick={togglePause}
              className="p-3 bg-white/10 hover:bg-white/20 rounded-full border border-white/10 transition-all active:scale-95"
              title={gameState.isPaused ? "Resume" : "Pause"}
            >
              {gameState.isPaused ? <Play className="w-6 h-6 fill-white" /> : <Pause className="w-6 h-6 fill-white" />}
            </button>
          </div>

          <div className="flex items-center gap-4 mt-2">
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase text-white/40 flex items-center gap-1"><Settings className="w-3 h-3" /> Difficulty:</span>
              {(['EASY', 'NORMAL', 'HARD'] as const).map((d) => (
                <button
                  key={d}
                  onClick={() => setDifficulty(d)}
                  className={cn(
                    "text-[10px] px-2 py-0.5 rounded border transition-all",
                    gameState.difficulty === d 
                      ? "bg-white text-black border-white font-bold" 
                      : "bg-transparent text-white/40 border-white/10 hover:border-white/30"
                  )}
                >
                  {d}
                </button>
              ))}
            </div>
            
            {/* Environmental Indicators */}
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setGameState(prev => ({ ...prev, allowSlowMo: !prev.allowSlowMo }))}
                className={cn(
                  "flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] uppercase font-bold transition-all",
                  gameState.allowSlowMo ? "bg-white/10 border-white/20 text-white" : "bg-red-500/20 border-red-500/50 text-red-400"
                )}
              >
                Slow-Mo: {gameState.allowSlowMo ? 'ON' : 'OFF'}
              </button>

              {gameState.isSlippery && (
                <div className="flex items-center gap-1 text-blue-400 animate-pulse">
                  <Droplets className="w-3 h-3" />
                  <span className="text-[10px] font-bold uppercase">Slippery Ground</span>
                </div>
              )}
              {gameState.isEarthquake && (
                <div className="flex items-center gap-1 text-yellow-400 animate-bounce">
                  <Zap className="w-3 h-3" />
                  <span className="text-[10px] font-bold uppercase">Earthquake!</span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col items-end gap-2 text-right">
          <div className="flex items-center gap-2 text-2xl font-bold tracking-tighter" style={{ color: agentB.color }}>
            {agentB.name} <ArrowUp className="w-6 h-6" />
          </div>
          <div className="bg-black/40 p-3 rounded border border-white/10 backdrop-blur-sm max-w-xs">
            <p className="text-xs text-white/50 uppercase mb-1">Maverick's Log</p>
            <p className="italic text-sm">"{agentB.trashTalk}"</p>
          </div>
          <div className="flex gap-4 mt-2 justify-end">
            <div className="flex flex-col items-end">
              <span className="text-[10px] uppercase text-white/40">Stability</span>
              <StabilityGauge stability={agentB.stability} color={agentB.color} reverse />
            </div>
            <div className="flex flex-col items-end">
              <span className="text-[10px] uppercase text-white/40">Height</span>
              <span className="text-xl font-bold">{agentB.height}m</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Simulation Area */}
      <div className={cn(
        "relative border-4 border-white/10 rounded-lg overflow-hidden transition-all duration-700",
        gameState.phase === 'STORM' ? "bg-slate-900 shadow-[0_0_50px_rgba(255,0,0,0.2)]" : 
        gameState.isEarthquake ? "bg-red-900/20 shadow-[0_0_30px_rgba(255,165,0,0.3)] animate-shake" :
        "bg-black/40 shadow-2xl"
      )}>
        <div ref={sceneRef} className="relative" />
        
        {/* Ghost Block Overlay */}
        {ghostBlock && (
          <div 
            className="absolute pointer-events-none border-2 border-dashed animate-pulse"
            style={{
              width: BLOCK_CONFIGS[ghostBlock.type].w,
              height: BLOCK_CONFIGS[ghostBlock.type].h,
              left: ghostBlock.x - BLOCK_CONFIGS[ghostBlock.type].w / 2,
              top: 50,
              transform: `rotate(${ghostBlock.rotation}deg)`,
              borderColor: gameState.phase === 'AGENT_A_TURN' ? agentA.color : agentB.color,
              backgroundColor: `${gameState.phase === 'AGENT_A_TURN' ? agentA.color : agentB.color}33`
            }}
          />
        )}

        {/* Storm Visuals */}
        {gameState.phase === 'STORM' && (
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {[...Array(20)].map((_, i) => (
              <div 
                key={i}
                className="absolute h-px bg-white/20 animate-storm-line"
                style={{
                  width: Math.random() * 100 + 50,
                  top: Math.random() * 100 + '%',
                  left: -200,
                  animationDelay: `${Math.random() * 2}s`,
                  animationDuration: `${Math.random() * 0.5 + 0.5}s`
                }}
              />
            ))}
          </div>
        )}

        {/* Slow Mo Indicator */}
        {gameState.slowMo && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-yellow-500 text-black px-4 py-1 rounded-full text-xs font-bold animate-bounce flex items-center gap-2">
            <Activity className="w-3 h-3" /> SLOW MOTION
          </div>
        )}
      </div>

      {/* Footer Controls */}
      <div className="mt-8 flex items-center gap-6">
        {gameState.phase === 'FINISHED' ? (
          <div className="flex flex-col items-center gap-4 animate-in fade-in zoom-in duration-500">
            <div className="flex flex-col items-center gap-1">
              <div className="flex items-center gap-3 text-3xl font-black italic">
                <Trophy className="w-10 h-10 text-yellow-400" />
                WINNER: <span style={{ color: gameState.winner === agentA.name ? agentA.color : agentB.color }}>{gameState.winner}</span>
              </div>
              {gameState.winnerReason && (
                <p className="text-white/60 text-sm font-medium italic">{gameState.winnerReason}</p>
              )}
            </div>
            <button 
              onClick={resetGame}
              className="group flex items-center gap-2 bg-white text-black px-8 py-3 rounded-full font-bold hover:bg-cyan-400 transition-all active:scale-95"
            >
              <RefreshCw className="w-5 h-5 group-hover:rotate-180 transition-transform duration-500" />
              NEW CONTEST
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-8 text-white/40">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-cyan-400" />
              <span>Slab: Base</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-orange-400" />
              <span>Pillar: Height</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-white" />
              <span>Cube: Balanced</span>
            </div>
          </div>
        )}
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes storm-line {
          0% { transform: translateX(0); opacity: 0; }
          50% { opacity: 1; }
          100% { transform: translateX(1200px); opacity: 0; }
        }
        .animate-storm-line {
          animation: storm-line linear infinite;
        }
        @keyframes shake {
          0%, 100% { transform: translate(0, 0); }
          25% { transform: translate(-2px, 2px); }
          50% { transform: translate(2px, -2px); }
          75% { transform: translate(-2px, -2px); }
        }
        .animate-shake {
          animation: shake 0.1s linear infinite;
        }
      `}} />
    </div>
  );
};

const StabilityGauge: React.FC<{ stability: number; color: string; reverse?: boolean }> = ({ stability, color, reverse }) => {
  const segments = 10;
  const activeSegments = Math.ceil((stability / 100) * segments);
  const isCritical = stability < 30;

  return (
    <div className={cn("flex flex-col gap-1", reverse ? "items-end" : "items-start")}>
      <div className={cn("flex gap-1", reverse && "flex-row-reverse")}>
        {[...Array(segments)].map((_, i) => (
          <div
            key={i}
            className={cn(
              "w-2 h-4 rounded-sm transition-all duration-300",
              i < activeSegments 
                ? (isCritical ? "bg-red-500 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.8)]" : "opacity-100 shadow-[0_0_5px_rgba(255,255,255,0.5)]") 
                : "opacity-20 bg-white/10"
            )}
            style={{ backgroundColor: (i < activeSegments && !isCritical) ? color : undefined }}
          />
        ))}
      </div>
      <span className={cn(
        "text-[10px] font-bold tracking-widest uppercase",
        isCritical ? "text-red-500 animate-pulse" : "text-white/40"
      )}>
        {isCritical ? "CRITICAL STABILITY" : `${stability}% STABLE`}
      </span>
    </div>
  );
};

export default GameCanvas;
