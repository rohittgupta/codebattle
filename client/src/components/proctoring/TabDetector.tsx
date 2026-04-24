// This is now handled by the useTabDetection hook + FullscreenManager
// This file exists as an optional wrapper if needed

'use client';
import React from 'react';

export const TabDetector: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return <>{children}</>;
};