import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  hover?: boolean;
}

const Card: React.FC<CardProps> = ({ 
  children, 
  className = '', 
  onClick, 
  hover = false 
}) => {
  const baseClasses = 'card';
  const interactiveClasses = onClick 
    ? 'cursor-pointer transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98]' 
    : '';
  const hoverClasses = hover ? 'hover:shadow-xl' : '';

  return (
    <div 
      className={`${baseClasses} ${interactiveClasses} ${hoverClasses} ${className}`}
      onClick={onClick}
    >
      {children}
    </div>
  );
};

export default Card;
