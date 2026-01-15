import React from 'react';
import { motion } from 'framer-motion';
import { Youtube, ExternalLink } from 'lucide-react';

const ChannelHeader = ({ channelInfo, isLive }) => {
  if (!channelInfo) return null;
  
  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center gap-6 mb-8"
      data-testid="channel-header"
    >
      {/* Channel Avatar */}
      <div className="relative">
        <motion.img
          src={channelInfo.channel_thumbnail}
          alt={channelInfo.channel_title}
          className="w-20 h-20 md:w-24 md:h-24 rounded-full border-4 border-red-500/50"
          style={{
            boxShadow: '0 0 30px rgba(255, 0, 0, 0.3)'
          }}
          whileHover={{ scale: 1.05 }}
        />
        
        {/* Live indicator */}
        {isLive && (
          <div className="absolute -bottom-1 -right-1 bg-red-500 px-2 py-0.5 rounded-full flex items-center gap-1">
            <span className="w-2 h-2 bg-white rounded-full pulse-live" />
            <span className="text-xs font-bold text-white">LIVE</span>
          </div>
        )}
      </div>
      
      {/* Channel Info */}
      <div className="flex-1">
        <div className="flex items-center gap-3">
          <Youtube className="text-red-500 w-6 h-6" />
          <h1 className="text-2xl md:text-3xl font-bold text-white">
            {channelInfo.channel_title}
          </h1>
        </div>
        
        <a
          href={`https://youtube.com/@${channelInfo.custom_url?.replace('@', '') || channelInfo.channel_id}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 text-zinc-400 hover:text-red-400 transition-colors mt-2 text-sm"
          data-testid="channel-link"
        >
          <span>@{channelInfo.custom_url?.replace('@', '') || 'channel'}</span>
          <ExternalLink size={14} />
        </a>
      </div>
    </motion.div>
  );
};

export default ChannelHeader;
