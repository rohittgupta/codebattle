'use client';
import React, { useRef } from 'react';
import Editor, { OnMount } from '@monaco-editor/react';

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language: string;
  readOnly?: boolean;
}

// Map our language names to Monaco language IDs
const monacoLanguageMap: Record<string, string> = {
  cpp: 'cpp',
  python: 'python',
  java: 'java',
  javascript: 'javascript',
};

export const CodeEditor: React.FC<CodeEditorProps> = ({ value, onChange, language, readOnly = false }) => {
  const editorRef = useRef<any>(null);

  const handleEditorMount: OnMount = (editor) => {
    editorRef.current = editor;
    editor.focus();
  };

  return (
    <div className="rounded-xl overflow-hidden border border-slate-700 flex-1 w-full h-full">
      <Editor
        height="100%"
        language={monacoLanguageMap[language] || 'plaintext'}
        value={value}
        onChange={(val) => onChange(val || '')}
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