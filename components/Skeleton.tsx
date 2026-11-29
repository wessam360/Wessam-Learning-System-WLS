'use client';

import React from 'react';

interface SkeletonProps {
  className?: string;
  variant?: 'text' | 'card' | 'circle' | 'rect';
  lines?: number;
}

export function Skeleton({ className = '', variant = 'rect', lines = 1 }: SkeletonProps) {
  if (variant === 'text' && lines > 1) {
    return (
      <div className={`space-y-2 ${className}`}>
        {Array.from({ length: lines }).map((_, i) => (
          <div
            key={i}
            className="h-3 rounded-md bg-[var(--card-border)] animate-pulse"
            style={{ width: i === lines - 1 ? '60%' : '100%' }}
          />
        ))}
      </div>
    );
  }

  const base = 'bg-[var(--card-border)] animate-pulse rounded-md';
  const shapes: Record<string, string> = {
    text: 'h-3 w-full',
    card: 'h-32 w-full',
    circle: 'w-10 h-10 rounded-full',
    rect: 'h-4 w-full',
  };

  return <div className={`${base} ${shapes[variant]} ${className}`} />;
}

export function SkeletonCard() {
  return (
    <div className="wls-card p-5 space-y-3">
      <div className="flex items-center gap-3">
        <Skeleton variant="circle" />
        <div className="flex-1 space-y-2">
          <Skeleton variant="text" className="w-1/3" />
          <Skeleton variant="text" className="w-1/4" />
        </div>
      </div>
      <Skeleton variant="text" lines={3} />
      <div className="flex gap-2">
        <Skeleton variant="rect" className="w-16 h-8" />
        <Skeleton variant="rect" className="w-16 h-8" />
      </div>
    </div>
  );
}

export function SkeletonList({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}