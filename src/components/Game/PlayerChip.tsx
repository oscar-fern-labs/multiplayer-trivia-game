import React from 'react';
import { Player } from '../../types';

interface PlayerChipProps {
  player: Player;
  showScore?: boolean;
  isActive?: boolean;
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
}

const PlayerChip: React.FC<PlayerChipProps> = ({
  player,
  showScore = true,
  isActive = false,
  size = 'md',
  onClick,
}) => {
  const sizeClasses = {
    sm: 'px-2 py-1 text-xs',
    md: 'px-3 py-1 text-sm',
    lg: 'px-4 py-2 text-base',
  };

  const baseClasses = `player-chip ${sizeClasses[size]} flex items-center space-x-2`;
  const activeClasses = isActive ? 'ring-2 ring-white ring-opacity-50 scale-105' : '';
  const interactiveClasses = onClick ? 'cursor-pointer transition-transform duration-200 hover:scale-105' : '';

  return (
    <div
      className={`${baseClasses} ${activeClasses} ${interactiveClasses}`}
      style={{ backgroundColor: player.color }}
      onClick={onClick}
    >
      <span className="font-medium truncate">{player.name}</span>
      {showScore && (
        <span className="bg-white bg-opacity-20 px-1.5 py-0.5 rounded-full text-xs font-bold">
          {player.score}
        </span>
      )}
    </div>
  );
};

export default PlayerChip;
