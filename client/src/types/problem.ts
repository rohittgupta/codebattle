export interface SampleIO {
  input: string;
  output: string;
  explanation?: string;
}

export interface Problem {
  _id: string;
  contest: string;
  letter: string;
  title: string;
  description: string;
  constraints: string;
  sampleInputs: SampleIO[];
  points: number;
  difficulty: 'easy' | 'medium' | 'hard';
  solvedBy: number;
  attemptedBy: number;
  createdAt: string;
}

export interface CreateProblemData {
  title: string;
  description: string;
  constraints: string;
  sampleInputs: SampleIO[];
  points: number;
  difficulty: 'easy' | 'medium' | 'hard';
}