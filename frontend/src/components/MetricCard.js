import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const AnimatedNumber = ({ value, className }) => {
  const [displayValue, setDisplayValue] = useState(value);
  
  useEffect(() => {
    // Animate from current to new value
    const start = displayValue;
    const end = value;
    const duration = 1000;
    const startTime = Date.now();
    
    const animate = () => {
      const now = Date.now();
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Easing function
      const easeOutCubic = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(start + (end - start) * easeOutCubic);
      
      setDisplayValue(current);
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };
    
    requestAnimationFrame(animate);
  }, [value]);
  
  const formattedValue = displayValue.toLocaleString();
  
  return (
    <span className={className}>
      {formattedValue.split('').map((char, index) => (
        <motion.span
          key={`${index}-${char}`}
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{
            type: "spring",
            stiffness: 100,
            damping: 20,
            delay: index * 0.02
          }}
          className="inline-block"
        >
          {char}
        </motion.span>
      ))}
    </span>
  );
};

const MetricCard = ({ 
  title, 
  value, 
  icon: Icon, 
  color = "red",
  subtitle,
  className = ""
}) => {
  const colorStyles = {
    red: {
      glow: "glow-border-red",
      text: "text-red-500",
      neon: "neon-red",
      border: "border-red-500/30",
      bg: "from-red-500/10 to-transparent"
    },
    cyan: {
      glow: "glow-border-cyan",
      text: "text-cyan-400",
      neon: "neon-cyan",
      border: "border-cyan-400/30",
      bg: "from-cyan-400/10 to-transparent"
    }
  };
  
  const style = colorStyles[color] || colorStyles.red;
  
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: "spring", stiffness: 100, damping: 20 }}
      className={`
        relative overflow-hidden rounded-3xl 
        bg-gradient-to-br ${style.bg}
        glass border ${style.border}
        p-8 md:p-12
        ${style.glow}
        hover:scale-[1.02] transition-transform duration-300
        ${className}
      `}
      data-testid={`metric-card-${title.toLowerCase().replace(/\s/g, '-')}`}
    >
      {/* Background decoration */}
      <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-gradient-to-br from-white/5 to-transparent blur-2xl" />
      
      {/* Label */}
      <div className="flex items-center gap-3 mb-6">
        {Icon && (
          <div className={`p-3 rounded-xl bg-white/5 ${style.text}`}>
            <Icon size={24} />
          </div>
        )}
        <span className="text-sm font-medium text-zinc-400 uppercase tracking-wider">
          {title}
        </span>
      </div>
      
      {/* Value */}
      <div className="relative z-10">
        <AnimatedNumber 
          value={value} 
          className={`font-mono-numbers text-6xl md:text-7xl lg:text-8xl ${style.text} ${style.neon}`}
        />
      </div>
      
      {/* Subtitle */}
      {subtitle && (
        <p className="mt-4 text-zinc-500 text-sm">
          {subtitle}
        </p>
      )}
    </motion.div>
  );
};

export default MetricCard;
