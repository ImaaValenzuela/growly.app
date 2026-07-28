import React from 'react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  variant?: 'primary' | 'danger' | 'ghost' | 'default';
  size?: 'sm' | 'md';
  icon?: ReactNode;
};

export const Button: React.FC<ButtonProps> = ({ 
  children, 
  variant = 'default', 
  size = 'md', 
  icon, 
  className = '', 
  ...props 
}) => {
  let btnClass = 'btn';
  if (variant === 'primary') btnClass += ' btn-primary';
  if (variant === 'danger') btnClass += ' btn-danger';
  if (variant === 'ghost') btnClass += ' btn-ghost';
  if (size === 'sm') btnClass += ' btn-sm';

  return (
    <button className={`${btnClass} ${className}`} {...props}>
      {icon && icon}
      {children}
    </button>
  );
};
