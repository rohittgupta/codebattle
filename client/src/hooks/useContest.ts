'use client';
import { useState, useCallback } from 'react';
import { contestAPI, problemAPI, submissionAPI } from '@/lib/api';
import { useContestStore } from '@/stores/contestStore';
import { Contest } from '@/types/contest';
import { Problem } from '@/types/problem';

export const useContest = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { setContest, setProblems, setIsRegistered } = useContestStore();

  const fetchContest = useCallback(async (identifier: string) => {
    try {
      setLoading(true);
      setError(null);
      const response: any = await contestAPI.getById(identifier);
      setContest(response.data.contest);
      return response.data.contest as Contest;
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [setContest]);

  const fetchProblems = useCallback(async (contestId: string) => {
    try {
      setLoading(true);
      const response: any = await problemAPI.getAll(contestId);
      setProblems(response.data.problems);
      return response.data.problems as Problem[];
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [setProblems]);

  const registerForContest = useCallback(async (contestId: string) => {
    try {
      setLoading(true);
      await contestAPI.register(contestId);
      setIsRegistered(true);
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [setIsRegistered]);

  const submitCode = useCallback(async (data: { contestId: string; problemId: string; code: string; language: string }) => {
    try {
      setLoading(true);
      const response: any = await submissionAPI.submit(data);
      return response.data.submission;
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { loading, error, fetchContest, fetchProblems, registerForContest, submitCode };
};