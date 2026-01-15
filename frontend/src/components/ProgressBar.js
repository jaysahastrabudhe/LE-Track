import React from 'react';
import { motion } from 'framer-motion';

// Custom milestones: 1000, 5000, 10000, 50000, 100000, 500000, 1000000, etc.
const MILESTONES = [1000, 5000, 10000, 50000, 100000, 500000, 1000000, 5000000, 10000000];

export const getNextMilestone = (current) => {
  for (const milestone of MILESTONES) {
    if (current < milestone) {
      return milestone;
    }
  }
  // For values above the highest milestone, calculate next one
  const magnitude = Math.pow(10, Math.floor(Math.log10(current)));
  return Math.ceil(current / magnitude) * magnitude + magnitude;
};

export const getPreviousMilestone = (current) => {
  let prev = 0;
  for (const milestone of MILESTONES) {
    if (current < milestone) {
      return prev;
    }
    prev = milestone;
  }
  return prev;
};

const ProgressBar = ({ current }) => {
  const previousMilestone = getPreviousMilestone(current);
  const nextMilestone = getNextMilestone(current);
  const progress = ((current - previousMilestone) / (nextMilestone - previousMilestone)) * 100;
  const remaining = nextMilestone - current;
  
  return (
    <div className="w-full" data-testid="progress-bar">
      {/* Labels */}
      <div className="flex justify-between items-center mb-3">
        <span className="text-zinc-400 text-sm font-medium">
          Progress to {nextMilestone.toLocaleString()}
        </span>
        <span className="text-white font-mono-numbers text-sm font-bold">
          {remaining.toLocaleString()} to go
        </span>
      </div>
      
      {/* Progress bar container */}
      <div className="relative h-3 bg-zinc-900 rounded-full overflow-hidden border border-zinc-800">
        {/* Animated fill */}
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ type: "spring", stiffness: 50, damping: 20 }}
          className="h-full rounded-full progress-animated"
          style={{
            background: 'linear-gradient(90deg, #666666 0%, #FFFFFF 100%)'
          }}
        />
        
        {/* Glow effect */}
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ type: "spring", stiffness: 50, damping: 20 }}
          className="absolute top-0 h-full rounded-full blur-sm opacity-50"
          style={{
            background: 'linear-gradient(90deg, #666666 0%, #FFFFFF 100%)'
          }}
        />
      </div>
      
      {/* Milestone markers */}
      <div className="flex justify-between mt-2">
        <span className="text-zinc-600 text-xs font-mono-numbers">
          {previousMilestone.toLocaleString()}
        </span>
        <span className="text-white text-xs font-mono-numbers font-bold">
          {nextMilestone.toLocaleString()}
        </span>
      </div>
    </div>
  );
};

export default ProgressBar;
