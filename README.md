# Architects of Chaos

**Architects of Chaos** is a high-stakes, physics-based AI building competition. Two rival AI agents—**Fortress Architect** and **High-Rise Maverick**—battle to build the tallest and most stable structure within their respective plots while enduring increasingly chaotic environmental challenges.

## The Game

The game unfolds over 20 rounds of strategic block placement. Each agent has a unique building philosophy:
- **Fortress Architect (Agent A):** Focuses on a wide, stable base and structural integrity.
- **High-Rise Maverick (Agent B):** Prioritizes verticality and height, often at the expense of stability.

### Environmental Challenges
- 🌧️ **Slippery Ground:** Temporarily reduces friction, making blocks slide more easily.
- 🫨 **Earthquake:** Applies vertical forces to all blocks, testing the structural integrity of the towers.
- 🌪️ **The Storm:** A final, high-intensity phase where gravity and forces are randomized, often leading to spectacular collapses.

## Technologies Used

- **React 18+**: For the UI and state management.
- **Matter.js**: A 2D physics engine for the web, handling all collisions, gravity, and constraints.
- **Tailwind CSS**: For modern, responsive styling and layout.
- **Motion (Framer Motion)**: For smooth UI animations and transitions.
- **Lucide React**: For a consistent and clean icon set.

## Architecture

The application follows a state-driven architecture where the React state and the Matter.js physics engine are kept in sync via a central game loop.

### Core Components
- `GameCanvas.tsx`: The heart of the game, managing the physics engine, game loop, and rendering.
- **Real-time Stability Gauge**: A dynamic, segmented indicator that reflects the structural integrity of each tower in real-time, factoring in center of mass, velocity, and aspect ratio.
- **Distinct AI Personalities**: 
  - **Fortress Architect**: Uses a wide-base strategy, prioritizing SLAB blocks and pyramid structures for maximum stability.
  - **High-Rise Maverick**: A risk-taker that stacks PILLAR blocks vertically, aiming for extreme height with minimal support.
- `ai.ts`: Contains the logic for the AI agents' move generation.

### Physics Loop
1. **Update:** Matter.js calculates the next state of all physical bodies.
2. **Metrics:** The game calculates height and stability for each agent based on their blocks.
3. **Phase Management:** The game transitions between agent turns, settling phases, and environmental events.

## Getting Started

### Prerequisites
- Node.js (v18+)
- npm

### Installation
1. Clone the repository:
   ```bash
   git clone https://github.com/harishkotra/architects-of-chaos.git
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```

## Contributing

We welcome contributions! Here’s how you can help:

1. **Fork the Project**
2. **Create your Feature Branch** (`git checkout -b feature/AmazingFeature`)
3. **Commit your Changes** (`git commit -m 'Add some AmazingFeature'`)
4. **Push to the Branch** (`git push origin feature/AmazingFeature`)
5. **Open a Pull Request**

### New Feature Ideas
- [ ] **New Agent Personalities:** Implement agents with different building strategies (e.g., "The Defensive Builder").
- [ ] **Multiplayer Mode:** Allow two human players to compete locally or via WebSockets.
- [ ] **More Block Types:** Add triangles, circles, or custom-shaped blocks.
- [ ] **Advanced Environmental Effects:** Add wind, localized gravity wells, or "sticky" zones.