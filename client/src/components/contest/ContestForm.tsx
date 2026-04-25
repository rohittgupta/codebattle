'use client';
import React, { useState } from 'react';
import { Input, Textarea, Select } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { contestAPI } from '@/lib/api';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';

export const ContestForm: React.FC = () => {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    startTime: '',
    duration: 120,
    visibility: 'public',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      // Ensure proper types before sending
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        startTime: new Date(form.startTime).toISOString(), // Convert to proper ISO string
        duration: Number(form.duration),                    // Ensure it's a number
        visibility: form.visibility as 'public' | 'private',
      };

      console.log('📤 Sending:', payload); // Debug — remove later
      
      const response: any = await contestAPI.create(payload);

      toast.success('Contest created successfully!');
      router.push(`/contests/${response.data.contest._id}`);
    } catch (err: any) {
      // Show specific field errors if available (e.g., "description must be at least 10 characters")
      const errorMsg = err.errors?.length > 0
        ? err.errors.join(', ')
        : err.message || 'Failed to create contest';
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl mx-auto space-y-6">
      <Card>
        <h3 className="text-lg font-bold mb-6 pb-4 border-b border-slate-700">📋 Basic Information</h3>
        <div className="space-y-4">
          <Input label="Contest Name" name="title" value={form.title} onChange={handleChange}
            placeholder="e.g., Weekly Challenge #42" required />
          <Textarea label="Description" name="description" value={form.description} onChange={handleChange}
            placeholder="Describe your contest..." required />
          <div className="grid grid-cols-2 gap-4">
            <Input label="Start Date & Time" name="startTime" type="datetime-local"
              value={form.startTime} onChange={handleChange} required />
            <Select label="Duration" name="duration" value={String(form.duration)} onChange={handleChange}
              options={[
                { value: '60', label: '1 hour' },
                { value: '120', label: '2 hours' },
                { value: '180', label: '3 hours' },
                { value: '240', label: '4 hours' },
              ]}
            />
          </div>
        </div>
      </Card>

      <Card>
        <h3 className="text-lg font-bold mb-6 pb-4 border-b border-slate-700">🔒 Visibility</h3>
        <div className="grid grid-cols-2 gap-4">
          {['public', 'private'].map((v) => (
            <div
              key={v}
              onClick={() => setForm({ ...form, visibility: v })}
              className={`p-4 rounded-xl border-2 cursor-pointer transition-all text-center ${
                form.visibility === v
                  ? 'border-red-500 bg-red-500/10'
                  : 'border-slate-700 bg-slate-800 hover:border-slate-600'
              }`}
            >
              <div className="font-semibold text-sm">{v === 'public' ? '🌐 Public' : '🔒 Private'}</div>
              <div className="text-xs text-slate-400 mt-1">
                {v === 'public' ? 'Anyone can join' : 'Invite code required'}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Button type="submit" size="lg" className="w-full" isLoading={loading}>
        🚀 Create Contest
      </Button>
    </form>
  );
};