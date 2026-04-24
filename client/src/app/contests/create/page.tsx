'use client';
import React from 'react';
import { useAuth } from '@/hooks/useAuth';
import { ContestForm } from '@/components/contest/ContestForm';

export default function CreateContestPage() {
  useAuth(true); // Require login

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 animate-fade-in">
      <div className="flex items-center gap-3 mb-8">
        <div className="w-1 h-8 bg-red-500 rounded" />
        <h1 className="text-3xl font-bold">Create New Contest</h1>
      </div>
      <ContestForm />
    </div>
  );
}