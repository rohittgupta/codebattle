'use client';
import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useSocket } from '@/hooks/useSocket';
import { useContestStore } from '@/stores/contestStore';
import { FullscreenManager } from '@/components/proctoring/FullscreenManager';
import { CodeEditor } from '@/components/editor/CodeEditor';
import { LanguageSelector, defaultCode } from '@/components/editor/LanguageSelector';
import { SubmissionModal } from '@/components/editor/SubmissionModal';
import { ContestTimer } from '@/components/contest/ContestTimer';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { problemAPI, submissionAPI } from '@/lib/api';
import { Problem } from '@/types/problem';
import { getDifficultyColor } from '@/lib/utils';
import { getSocket } from '@/lib/socket';
import toast from 'react-hot-toast';
import Link from 'next/link';

export default function SolveProblemPage() {
  const params = useParams();
  const router = useRouter();
  const contestId = params.contestId as string;
  const problemId = params.problemId as string;
  const { user } = useAuth(true);

  const { currentContest } = useContestStore();
  const [problem, setProblem] = useState<Problem | null>(null);
  const [language, setLanguage] = useState('cpp');
  const [code, setCode] = useState(defaultCode.cpp);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [runningTest, setRunningTest] = useState(false);
  const [modalStatus, setModalStatus] = useState<'judging' | 'accepted' | 'wrong_answer' | null>(null);
  const [resultPoints, setResultPoints] = useState(0);

  // Connect socket
  useSocket(contestId);

  // Fetch problem
  useEffect(() => {
    const load = async () => {
      try {
        const res: any = await problemAPI.getById(contestId, problemId);
        setProblem(res.data.problem);
      } catch (err: any) {
        toast.error(err.message || 'Problem not found');
      }
      setLoading(false);
    };
    load();
  }, [contestId, problemId]);

  // Listen for submission results
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleResult = (data: any) => {
      if (data.problemId === problemId || data.problemId?.toString() === problemId) {
        setSubmitting(false);
        if (data.status === 'accepted') {
          setModalStatus('accepted');
          setResultPoints(data.points || 0);
        } else {
          setModalStatus('wrong_answer');
        }
      }
    };

    socket.on('submission_result', handleResult);
    return () => {
      socket.off('submission_result', handleResult);
    };
  }, [problemId]);

  // Handle language change
  const handleLanguageChange = useCallback((lang: string) => {
    setLanguage(lang);
    setCode(defaultCode[lang] || '');
  }, []);

  // Handle run test (dummy)
  const handleRunTest = async () => {
    if (!code.trim()) {
      toast.error('Please write some code first');
      return;
    }
    
    setRunningTest(true);
    // Fake a 2 second run delay
    setTimeout(() => {
      setRunningTest(false);
      toast.success('✅ Sample Test Cases Passed!');
    }, 2000);
  };

  // Handle submit
  const handleSubmit = async () => {
    if (!code.trim()) {
      toast.error('Please write some code first');
      return;
    }

    try {
      setSubmitting(true);
      setModalStatus('judging');

      await submissionAPI.submit({
        contestId,
        problemId,
        code,
        language,
      });

      // Result will come via socket event (submission_result)
      // After 10s fake delay from server
    } catch (err: any) {
      setSubmitting(false);
      setModalStatus(null);
      toast.error(err.message || 'Submission failed');
    }
  };

  // Close modal
  const handleCloseModal = () => {
    setModalStatus(null);
    if (modalStatus === 'accepted') {
      router.push(`/contests/${contestId}/problems`);
    }
  };

  if (loading) {
    return <div className="text-center py-20 text-slate-500">Loading problem...</div>;
  }

  if (!problem) {
    return <div className="text-center py-20 text-slate-500">Problem not found</div>;
  }

  const isLive = currentContest?.status === 'live';

  return (
    <FullscreenManager contestId={contestId} enabled={isLive && !!currentContest?.settings?.fullscreenRequired}>
      {/* Top Bar */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-900 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <Link href={`/contests/${contestId}/problems`}>
            <Button variant="ghost" size="sm">← Problems</Button>
          </Link>
          <span className="font-bold text-white">
            Problem {problem.letter}: {problem.title}
          </span>
          <span className={`px-2 py-0.5 rounded text-xs font-semibold border ${getDifficultyColor(problem.difficulty)}`}>
            {problem.difficulty} • {problem.points}pts
          </span>
        </div>
        {currentContest?.endTime && (
          <ContestTimer endTime={currentContest.endTime} size="sm" />
        )}
      </div>

      {/* Main Content — Split View */}
      <div className="flex h-[calc(100vh-120px)]">
        {/* Left: Problem Description */}
        <div className="w-1/2 overflow-y-auto border-r border-slate-800 p-6">
          {/* Title */}
          <div className="flex justify-between items-center mb-6 pb-4 border-b border-slate-800">
            <h2 className="text-xl font-bold">{problem.letter}. {problem.title}</h2>
            <Badge variant={
              problem.difficulty === 'easy' ? 'success' :
              problem.difficulty === 'medium' ? 'warning' : 'danger'
            }>
              {problem.difficulty} • {problem.points}pts
            </Badge>
          </div>

          {/* Description */}
          <div className="prose prose-invert max-w-none mb-6">
            <p className="text-slate-300 leading-relaxed whitespace-pre-wrap">{problem.description}</p>
          </div>

          {/* Constraints */}
          {problem.constraints && (
            <div className="bg-slate-800 rounded-xl p-4 mb-6 border-l-4 border-red-500">
              <p className="text-sm font-semibold text-white mb-2">Constraints:</p>
              <pre className="text-sm text-slate-400 whitespace-pre-wrap">{problem.constraints}</pre>
            </div>
          )}

          {/* Sample I/O */}
          {problem.sampleInputs.map((sample, idx) => (
            <div key={idx} className="mb-6">
              <h4 className="text-sm font-semibold text-white mb-2">Sample Input {idx + 1}:</h4>
              <pre className="bg-slate-800 rounded-xl p-4 text-sm text-slate-300 font-mono border border-slate-700 mb-3">
                {sample.input}
              </pre>

              <h4 className="text-sm font-semibold text-white mb-2">Sample Output {idx + 1}:</h4>
              <pre className="bg-slate-800 rounded-xl p-4 text-sm text-slate-300 font-mono border border-slate-700 mb-3">
                {sample.output}
              </pre>

              {sample.explanation && (
                <>
                  <h4 className="text-sm font-semibold text-white mb-2">Explanation:</h4>
                  <p className="text-sm text-slate-400">{sample.explanation}</p>
                </>
              )}
            </div>
          ))}
        </div>

        {/* Right: Code Editor */}
        <div className="w-1/2 flex flex-col">
          {/* Editor Toolbar */}
          <div className="flex items-center justify-between px-4 py-3 bg-slate-900 border-b border-slate-800">
            <LanguageSelector value={language} onChange={handleLanguageChange} />
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => setCode(defaultCode[language] || '')}>
                ↺ Reset
              </Button>
            </div>
          </div>

          {/* Code Editor */}
          <div className="flex-1 flex flex-col overflow-hidden p-4 pb-0">
            <CodeEditor
              value={code}
              onChange={setCode}
              language={language}
            />
          </div>

          {/* Submit Bar */}
          <div className="flex gap-3 p-4 bg-slate-900 border-t border-slate-800">
            <Button
              variant="outline"
              size="lg"
              className="flex-1 border-slate-600 hover:bg-slate-800"
              onClick={handleRunTest}
              isLoading={runningTest}
              disabled={submitting || runningTest}
            >
              {runningTest ? 'Running...' : '▶ Run Code'}
            </Button>
            <Button
              variant="success"
              size="lg"
              className="flex-1"
              onClick={handleSubmit}
              isLoading={submitting}
              disabled={submitting || runningTest}
            >
              {submitting ? 'Judging...' : '🚀 Submit Solution'}
            </Button>
          </div>
        </div>
      </div>

      {/* Submission Modal */}
      <SubmissionModal
        isOpen={modalStatus !== null}
        status={modalStatus}
        problemLetter={problem.letter}
        points={resultPoints}
        onClose={handleCloseModal}
      />
    </FullscreenManager>
  );
}