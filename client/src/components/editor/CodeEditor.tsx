'use client';
import React, { useRef } from 'react';
import dynamic from 'next/dynamic';

// Dynamic import to avoid SSR issues with Monaco
const Editor = dynamic(() => import('@monaco-editor/react').then((mod) => mod.default), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center h-full bg-slate-900 rounded-xl">
      <div className="text-slate-500">Loading editor...</div>
    </div>
  ),
});

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language: string;
  readOnly?: boolean;
}

const monacoLanguageMap: Record<string, string> = {
  cpp: 'cpp',
  python: 'python',
  java: 'java',
  javascript: 'javascript',
};

export const CodeEditor: React.FC<CodeEditorProps> = ({ value, onChange, language, readOnly = false }) => {
  const editorRef = useRef<any>(null);

  const handleEditorMount = (editor: any) => {
    editorRef.current = editor;
    editor.focus();
  };

  return (
    <div className="rounded-xl overflow-hidden border border-slate-700 flex-1 min-h-[400px]">
      <Editor
        height="100%"
        language={monacoLanguageMap[language] || 'plaintext'}
        value={value}
        onChange={(val: any) => onChange(val || '')}
        onMount={handleEditorMount}
        theme="vs-dark"
        options={{
          fontSize: 14,
          fontFamily: "'Fira Code', 'Courier New', monospace",
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          readOnly,
          wordWrap: 'on',
          lineNumbers: 'on',
          tabSize: 4,
          automaticLayout: true,
          padding: { top: 16 },
          renderLineHighlight: 'line',
          cursorBlinking: 'smooth',
          smoothScrolling: true,
        }}
      />
    </div>
  );
};