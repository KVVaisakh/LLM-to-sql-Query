export interface QueryResponse {
  answer: string;
  data?: Record<string, unknown>[];
  columns?: string[];
  error?: string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  data?: Record<string, unknown>[];
  columns?: string[];
  isError?: boolean;
}
