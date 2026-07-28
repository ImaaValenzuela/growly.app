import React from 'react';
import type { ReactNode } from 'react';

type CardProps = {
  children: ReactNode;
  className?: string;
};

export const Card: React.FC<CardProps> = ({ children, className = '' }) => {
  return (
    <div className={`card ${className}`}>
      {children}
    </div>
  );
};

type StatCardProps = {
  label: string;
  value: string | number;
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
