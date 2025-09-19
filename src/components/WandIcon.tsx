import React from 'react';

interface WandIconProps {
  className?: string;
  size?: number;
  isReady?: boolean;
  isCasting?: boolean;
  onClick?: () => void;
}

export const WandIcon: React.FC<WandIconProps> = ({ 
  className = '', 
  size = 24, 
  isReady = false, 
  isCasting = false,
  onClick 
}) => {
  const baseClasses = "transition-all duration-300 cursor-pointer";
  const readyClasses = isReady ? "text-yellow-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.8)] scale-110" : "text-gray-400";
  const castingClasses = isCasting ? "animate-pulse scale-125 rotate-12" : "";
  
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${baseClasses} ${readyClasses} ${castingClasses} ${className}`}
      onClick={onClick}
    >
      {/* Wand Handle */}
      <rect
        x="15"
        y="70"
        width="6"
        height="25"
        rx="3"
        fill="currentColor"
        opacity="0.8"
      />
      
      {/* Wand Shaft */}
      <line
        x1="18"
        y1="70"
        x2="75"
        y2="13"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
      
      {/* Wand Tip */}
      <circle
        cx="75"
        cy="13"
        r="4"
        fill="currentColor"
      />
      
      {/* Magic Sparkles */}
      <g className={isReady ? "animate-twinkle" : "opacity-30"}>
        {/* Large Sparkle */}
        <path
          d="M85 8 L87 12 L91 10 L87 14 L85 18 L83 14 L79 10 L83 12 Z"
          fill="currentColor"
        />
        
        {/* Medium Sparkle */}
        <path
          d="M70 25 L71 27 L73 26 L71 28 L70 30 L69 28 L67 26 L69 27 Z"
          fill="currentColor"
        />
        
        {/* Small Sparkle */}
        <circle cx="82" cy="20" r="1.5" fill="currentColor" />
        <circle cx="65" cy="35" r="1" fill="currentColor" />
      </g>
      
      {/* Casting Effect */}
      {isCasting && (
        <g className="animate-spin origin-[75px_13px]">
          <circle
            cx="75"
            cy="13"
            r="8"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeDasharray="4 4"
            opacity="0.6"
          />
        </g>
      )}
    </svg>
  );
};

// Add custom CSS for twinkle animation
export const WandIconStyles = () => (
  <style jsx global>{`
    @keyframes twinkle {
      0%, 100% { opacity: 0.3; transform: scale(0.8); }
      50% { opacity: 1; transform: scale(1.2); }
    }
    
    .animate-twinkle {
      animation: twinkle 2s ease-in-out infinite;
    }
  `}</style>
);
