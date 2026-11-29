'use client';

import React from 'react';

interface IconInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  icon: React.ReactNode;
  wrapperClassName?: string;
}

export function IconInput({ icon, wrapperClassName = '', className = '', style, ...props }: IconInputProps) {
  return (
    <div className={`relative ${wrapperClassName}`}>
      <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--muted-text)] flex items-center justify-center">
        {icon}
      </span>
      <input
        {...props}
        className={`wls-input w-full py-3 pr-4 text-sm ${className}`}
        style={{ paddingLeft: '3rem', ...style }}
      />
    </div>
  );
}