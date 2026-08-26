import type { QueryResponse } from '../types';

export async function sendQuery(question: string): Promise<QueryResponse> {
  const res = await fetch('/api/query', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question }),
  });

  const json = await res.json();

  if (!res.ok) {
    throw new Error(json.error || 'Something went wrong. Please try again.');
  }

  return json as QueryResponse;
}
