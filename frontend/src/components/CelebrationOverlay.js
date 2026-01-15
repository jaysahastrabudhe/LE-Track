import React, { useEffect, useState } from 'react';
import Confetti from 'react-confetti';
import { motion, AnimatePresence } from 'framer-motion';
import { Pizza, PartyPopper, Sparkles } from 'lucide-react';

const CelebrationOverlay = ({ show, milestone, onClose }) => {
  const [windowSize, setWindowSize] = useState({
    width: window.innerWidth,
    height: window.innerHeight,
  });
  
  useEffect(() => {
    const handleResize = () => {
      setWindowSize({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };
    
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  
  // Auto-close after 8 seconds
  useEffect(() => {
    if (show) {
      const timer = setTimeout(() => {
        onClose();
      }, 8000);
      return () => clearTimeout(timer);
    }
  }, [show, onClose]);
  
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center"
          onClick={onClose}
          data-testid="celebration-overlay"
        >
          {/* Dark overlay */}
          <div className="absolute inset-0 bg-black/90" />
          
          {/* Fireworks background */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.3 }}
            className="absolute inset-0 bg-cover bg-center"
            style={{
              backgroundImage: 'url(https://images.unsplash.com/photo-1690471316690-0ebd0f3254e5?crop=entropy&cs=srgb&fm=jpg&q=85)'
            }}
          />
          
          {/* Confetti */}
          <Confetti
            width={windowSize.width}
            height={windowSize.height}
            numberOfPieces={300}
            recycle={true}
            colors={['#FF0000', '#FFD60A', '#29D8FF', '#FF9F0A', '#FFFFFF']}
            gravity={0.1}
          />
          
          {/* Content */}
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            exit={{ scale: 0, rotate: 180 }}
            transition={{ type: "spring", bounce: 0.5 }}
            className="relative z-10 text-center px-4"
          >
            {/* Floating decorations */}
            <motion.div
              animate={{ y: [-10, 10, -10] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="absolute -left-20 top-0"
            >
              <PartyPopper size={60} className="text-yellow-400" />
            </motion.div>
            <motion.div
              animate={{ y: [10, -10, 10] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="absolute -right-20 top-0"
            >
              <Sparkles size={60} className="text-cyan-400" />
            </motion.div>
            
            {/* Pizza Image */}
            <motion.div
              animate={{ 
                rotate: [0, 5, -5, 0],
                scale: [1, 1.05, 1]
              }}
              transition={{ duration: 2, repeat: Infinity }}
              className="mb-8"
            >
              <img
                src="https://images.unsplash.com/photo-1716745142127-89c75a65aeef?crop=entropy&cs=srgb&fm=jpg&q=85&w=600"
                alt="Pizza Celebration"
                className="w-64 h-64 md:w-80 md:h-80 object-cover rounded-full mx-auto shadow-2xl border-4 border-yellow-400"
                style={{
                  boxShadow: '0 0 60px rgba(255, 159, 10, 0.5), 0 0 100px rgba(255, 59, 48, 0.3)'
                }}
              />
            </motion.div>
            
            {/* Text */}
            <motion.div
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              <div className="flex items-center justify-center gap-4 mb-4">
                <Pizza className="text-yellow-400 w-10 h-10" />
                <h1 className="text-4xl md:text-6xl font-black text-white">
                  MILESTONE!
                </h1>
                <Pizza className="text-yellow-400 w-10 h-10" />
              </div>
              
              <motion.p
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ duration: 0.5, repeat: Infinity, repeatDelay: 1 }}
                className="text-6xl md:text-8xl font-mono-numbers text-transparent bg-clip-text"
                style={{
                  backgroundImage: 'linear-gradient(135deg, #FF9F0A 0%, #FF3B30 100%)'
                }}
              >
                {milestone?.toLocaleString()}
              </motion.p>
              
              <p className="text-2xl md:text-3xl text-zinc-300 mt-4 font-semibold">
                SUBSCRIBERS!
              </p>
              
              <p className="text-zinc-500 mt-6 text-lg">
                Click anywhere to continue...
              </p>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default CelebrationOverlay;
