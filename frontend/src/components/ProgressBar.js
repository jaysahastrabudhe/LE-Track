import React from 'react';
import { motion } from 'framer-motion';

const ProgressBar = ({ current, milestone }) => {
  const previousMilestone = Math.floor(current / 1000) * 1000;
  const nextMilestone = previousMilestone + 1000;
  const progress = ((current - previousMilestone) / 1000) * 100;
  const remaining = nextMilestone - current;
  
  return (
    <div className="w-full" data-testid="progress-bar">
      {/* Labels */}
      <div className="flex justify-between items-center mb-3">
        <span className="text-zinc-400 text-sm font-medium">
          Progress to {nextMilestone.toLocaleString()}
        </span>
        <span className="text-zinc-300 font-mono-numbers text-sm">
          {remaining.toLocaleString()} to go
        </span>
      </div>
      
      {/* Progress bar container */}
      <div className="relative h-3 bg-zinc-800/80 rounded-full overflow-hidden">
        {/* Animated fill */}
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ type: "spring", stiffness: 50, damping: 20 }}
          className="h-full rounded-full progress-animated"
          style={{
            background: 'linear-gradient(90deg, #FF0000 0%, #FFD60A 100%)'
          }}
        />
        
        {/* Glow effect */}
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ type: "spring", stiffness: 50, damping: 20 }}
          className="absolute top-0 h-full rounded-full blur-sm opacity-50"
          style={{
            background: 'linear-gradient(90deg, #FF0000 0%, #FFD60A 100%)'
          }}
        />
      </div>
      
      {/* Milestone markers */}
      <div className="flex justify-between mt-2">
        <span className="text-zinc-500 text-xs font-mono-numbers">
          {previousMilestone.toLocaleString()}
        </span>
        <span className="text-yellow-400 text-xs font-mono-numbers font-bold">
          {nextMilestone.toLocaleString()}
        </span>
      </div>
    </div>
  );
};

export default ProgressBar;
