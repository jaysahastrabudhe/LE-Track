import React, { useEffect, useState, useRef, useCallback } from "react";
import "@/App.css";
import axios from "axios";
import { Users, Eye, Video, RefreshCw, Loader2 } from "lucide-react";
import MetricCard from "./components/MetricCard";
import CelebrationOverlay from "./components/CelebrationOverlay";
import ProgressBar, { getNextMilestone, getPreviousMilestone } from "./components/ProgressBar";
import ChannelHeader from "./components/ChannelHeader";
import { motion } from "framer-motion";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;
const CHANNEL_HANDLE = "lets_enterprise";
const REFRESH_INTERVAL = 30000; // 30 seconds

// Let's Enterprise brand logo
const BRAND_LOGO = "https://customer-assets.emergentagent.com/job_subcount-tracker/artifacts/0h0mzmdw_logo.webp";

// Custom milestones: 1000, 5000, 10000, 50000, 100000, etc.
const MILESTONES = [1000, 5000, 10000, 50000, 100000, 500000, 1000000, 5000000, 10000000];

const getLastCrossedMilestone = (current) => {
  let lastMilestone = 0;
  for (const milestone of MILESTONES) {
    if (current >= milestone) {
      lastMilestone = milestone;
    } else {
      break;
    }
  }
  return lastMilestone;
};

function App() {
  const [channelInfo, setChannelInfo] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [showCelebration, setShowCelebration] = useState(false);
  const [celebrationMilestone, setCelebrationMilestone] = useState(null);
  const [countdown, setCountdown] = useState(30);
  
  const previousSubsRef = useRef(null);
  const lastCelebratedMilestoneRef = useRef(null);

  // Fetch channel info by handle
  const fetchChannelInfo = useCallback(async () => {
    try {
      const response = await axios.get(`${API}/youtube/channel-by-handle`, {
        params: { handle: CHANNEL_HANDLE }
      });
      setChannelInfo(response.data);
      return response.data.channel_id;
    } catch (err) {
      console.error("Error fetching channel info:", err);
      setError("Failed to find channel. Please check the handle.");
      throw err;
    }
  }, []);

  // Fetch channel stats
  const fetchStats = useCallback(async (channelId) => {
    try {
      const response = await axios.get(`${API}/youtube/stats/${channelId}`);
      const newStats = response.data;
      
      // Check for milestone celebration using custom milestones
      const currentSubs = newStats.subscriber_count;
      const currentCrossedMilestone = getLastCrossedMilestone(currentSubs);
      
      if (previousSubsRef.current !== null) {
        const previousCrossedMilestone = getLastCrossedMilestone(previousSubsRef.current);
        
        // Trigger celebration if we crossed a new milestone
        if (currentCrossedMilestone > previousCrossedMilestone && currentCrossedMilestone !== lastCelebratedMilestoneRef.current) {
          setCelebrationMilestone(currentCrossedMilestone);
          setShowCelebration(true);
          lastCelebratedMilestoneRef.current = currentCrossedMilestone;
          
          // Record milestone in backend
          try {
            await axios.post(`${API}/youtube/milestone`, null, {
              params: {
                channel_id: channelId,
                milestone: currentCrossedMilestone,
                subscriber_count: currentSubs
              }
            });
          } catch (e) {
            console.error("Failed to record milestone:", e);
          }
        }
      }
      
      previousSubsRef.current = currentSubs;
      setStats(newStats);
      setLastUpdate(new Date());
      setError(null);
    } catch (err) {
      console.error("Error fetching stats:", err);
      if (err.response?.status === 429) {
        setError("API quota exceeded. Please try again later.");
      } else {
        setError("Failed to fetch channel statistics.");
      }
    }
  }, []);

  // Initial load
  useEffect(() => {
    const init = async () => {
      setLoading(true);
      try {
        const channelId = await fetchChannelInfo();
        await fetchStats(channelId);
      } catch (err) {
        // Error already handled
      } finally {
        setLoading(false);
      }
    };
    
    init();
  }, [fetchChannelInfo, fetchStats]);

  // Periodic refresh
  useEffect(() => {
    if (!channelInfo?.channel_id) return;
    
    const interval = setInterval(() => {
      fetchStats(channelInfo.channel_id);
    }, REFRESH_INTERVAL);
    
    return () => clearInterval(interval);
  }, [channelInfo, fetchStats]);

  // Countdown timer
  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          return 30;
        }
        return prev - 1;
      });
    }, 1000);
    
    return () => clearInterval(timer);
  }, [lastUpdate]);

  // Manual refresh
  const handleRefresh = async () => {
    if (!channelInfo?.channel_id) return;
    setLoading(true);
    await fetchStats(channelInfo.channel_id);
    setCountdown(30);
    setLoading(false);
  };

  // Test celebration (for demo)
  const triggerTestCelebration = () => {
    const testMilestone = stats ? getNextMilestone(stats.subscriber_count) : 1000;
    setCelebrationMilestone(testMilestone);
    setShowCelebration(true);
  };

  if (loading && !stats) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center"
        >
          <Loader2 className="w-16 h-16 text-white animate-spin mx-auto mb-4" />
          <p className="text-zinc-400 text-lg">Loading channel data...</p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black p-4 md:p-8 lg:p-12" data-testid="subscriber-tracker">
      {/* Celebration Overlay */}
      <CelebrationOverlay
        show={showCelebration}
        milestone={celebrationMilestone}
        onClose={() => setShowCelebration(false)}
      />
      
      <div className="max-w-7xl mx-auto">
        {/* Header with brand logo */}
        <ChannelHeader channelInfo={channelInfo} isLive={true} logoUrl={BRAND_LOGO} />
        
        {/* Error Message */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/5 border border-white/20 rounded-xl p-4 mb-6"
            data-testid="error-message"
          >
            <p className="text-zinc-300">{error}</p>
          </motion.div>
        )}
        
        {/* Main Stats Grid */}
        {stats && (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              <MetricCard
                title="Subscribers"
                value={stats.subscriber_count}
                icon={Users}
                color="white"
                subtitle={stats.hidden_subscriber_count ? "Subscriber count is hidden" : null}
              />
              
              <MetricCard
                title="Total Views"
                value={stats.view_count}
                icon={Eye}
                color="gray"
              />
            </div>
            
            {/* Progress Bar */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="glass rounded-3xl p-6 md:p-8 border border-white/10 mb-8"
            >
              <ProgressBar current={stats.subscriber_count} />
            </motion.div>
            
            {/* Bottom Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Video Count Card */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="glass rounded-2xl p-6 border border-white/10"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 rounded-lg bg-white/10">
                    <Video className="text-white" size={20} />
                  </div>
                  <span className="text-zinc-400 text-sm uppercase tracking-wider">Videos</span>
                </div>
                <p className="font-mono-numbers text-4xl text-white neon-white" data-testid="video-count">
                  {stats.video_count.toLocaleString()}
                </p>
              </motion.div>
              
              {/* Refresh Info Card */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="glass rounded-2xl p-6 border border-white/10"
              >
                <div className="flex items-center justify-between mb-4">
                  <span className="text-zinc-400 text-sm uppercase tracking-wider">Next Update</span>
                  <button
                    onClick={handleRefresh}
                    disabled={loading}
                    className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors disabled:opacity-50"
                    data-testid="refresh-button"
                  >
                    <RefreshCw className={`text-white ${loading ? 'animate-spin' : ''}`} size={18} />
                  </button>
                </div>
                <p className="font-mono-numbers text-4xl text-white" data-testid="countdown-timer">
                  {countdown}s
                </p>
                {lastUpdate && (
                  <p className="text-zinc-500 text-xs mt-2">
                    Last: {lastUpdate.toLocaleTimeString()}
                  </p>
                )}
              </motion.div>
              
              {/* Test Celebration Button */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="glass rounded-2xl p-6 border border-white/10 flex flex-col justify-center"
              >
                <button
                  onClick={triggerTestCelebration}
                  className="w-full py-4 rounded-xl font-bold text-lg transition-all hover:scale-105 bg-white text-black hover:bg-zinc-200"
                  style={{
                    boxShadow: '0 0 30px rgba(255, 255, 255, 0.3)'
                  }}
                  data-testid="test-celebration-button"
                >
                  Test Celebration
                </button>
                <p className="text-zinc-500 text-xs text-center mt-3">
                  Preview the pizza celebration!
                </p>
              </motion.div>
            </div>
            
            {/* Milestones Info */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="mt-8 text-center"
            >
              <p className="text-zinc-500 text-sm">
                🍕 Celebrations at: 1K • 5K • 10K • 50K • 100K • 500K • 1M subscribers
              </p>
            </motion.div>
          </>
        )}
        
        {/* Footer */}
        <motion.footer
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="text-center mt-12 text-zinc-600 text-sm"
        >
          <p>Powered by YouTube Data API v3</p>
          <p className="mt-1">Auto-refresh every 30 seconds</p>
        </motion.footer>
      </div>
    </div>
  );
}

export default App;
