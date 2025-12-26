import { FC } from 'react';

interface GlobeIconProps {
  className?: string;
}

export const GlobeIcon: FC<GlobeIconProps> = ({ className = "w-16 h-16" }) => {
  return (
    <svg 
      viewBox="0 0 64 64" 
      className={`${className} text-muted-foreground animate-pulse-soft`}
      fill="none" 
      stroke="currentColor" 
      strokeWidth="1.5"
    >
      {/* Outer circle */}
      <circle cx="32" cy="32" r="24" />
      
      {/* Vertical ellipse */}
      <ellipse cx="32" cy="32" rx="10" ry="24" />
      
      {/* Horizontal lines */}
      <path d="M10 24 h44" />
      <path d="M8 32 h48" />
      <path d="M10 40 h44" />
      
      {/* Crosshair in center */}
      <circle cx="32" cy="32" r="3" />
      <line x1="32" y1="26" x2="32" y2="22" />
      <line x1="32" y1="38" x2="32" y2="42" />
      <line x1="26" y1="32" x2="22" y2="32" />
      <line x1="38" y1="32" x2="42" y2="32" />
    </svg>
  );
};
