import React from 'react';
import type { ReactNode } from 'react';

type CardProps = {
  children: ReactNode;
  className?: string;
  style?: React.CSSProperties;
};

export const Card: React.FC<CardProps> = ({ children, className = '', style }) => {
  return (
    <div className={`card ${className}`} style={style}>
      {children}
    </div>
  );
};

type StatCardProps = {
  label: string;
  value: ReactNode;
  valueColor?: 'green' | 'red' | 'blue' | 'neutral';
  subtext?: string;
};

export const StatCard: React.FC<StatCardProps> = ({ label, value, valueColor, subtext }) => {
  return (
    <div className="card">
      <div className="stat-label">{label}</div>
      <div className={`stat-value ${valueColor || ''}`}>{value}</div>
      {subtext && <div className="stat-sub">{subtext}</div>}
    </div>
  );
};
