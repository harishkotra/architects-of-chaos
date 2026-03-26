/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import GameCanvas from './components/GameCanvas';

export default function App() {
  return (
    <div className="w-screen h-screen bg-[#0a0a12] flex flex-col items-center justify-center relative overflow-hidden">
      <GameCanvas />
      
      <footer className="absolute bottom-6 left-0 right-0 flex flex-col sm:flex-row justify-center items-center gap-2 sm:gap-6 text-xs sm:text-sm text-white/40 font-medium z-50 pointer-events-auto">
        <a 
          href="https://harishkotra.me" 
          target="_blank" 
          rel="noopener noreferrer"
          className="hover:text-white transition-colors flex items-center gap-1"
        >
          Built by <span className="text-white/70 hover:text-white transition-colors">Harish Kotra</span>
        </a>
        <span className="hidden sm:block w-1 h-1 rounded-full bg-white/20" />
        <a 
          href="https://dailybuild.xyz" 
          target="_blank" 
          rel="noopener noreferrer"
          className="hover:text-white transition-colors underline underline-offset-4 decoration-white/20 hover:decoration-white"
        >
          Checkout all my other builds
        </a>
      </footer>
    </div>
  );
}

