import { GoogleGenerativeAI } from '@google/generative-ai';
import { z } from 'zod';
import { getSchemaDescription } from './schemaService.js';
import type { QueryPlan } from '../types/index.js';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
const model = genAI.getGenerativeModel({ model: 'gemini-3.6-flash' });

// Zod schema for validating the LLM's JSON output
const ConditionSchema = z.object({
  column: z.string(),
  operator: z.enum(['=', '!=', '>', '<', '>=', '<=', 'LIKE']),
  value: z.union([z.string(), z.number()]),
});

const AggregationSchema = z.object({
  function: z.enum(['COUNT', 'SUM', 'AVG', 'MAX', 'MIN']),
  column: z.string(),
  alias: z.string(),
});

const QueryPlanSchema = z.object({
  table: z.string(),
  operation: z.enum(['SELECT', 'AGGREGATE']),
  columns: z.array(z.string()),
  aggregations: z.array(AggregationSchema).optional(),
  conditions: z.array(ConditionSchema).optional(),
  groupBy: z.array(z.string()).optional(),
  orderBy: z
    .object({
      column: z.string(),
      direction: z.enum(['ASC', 'DESC']),
    })
    .optional(),
  limit: z.number().int().positive().max(100).optional(),
});

export async function generateQueryPlan(question: string): Promise<QueryPlan> {
  const schemaDescription = getSchemaDescription();

  const prompt = `You are a data analyst assistant for a banking application. Your job is to understand a user's natural language question and generate a structured JSON query plan.

${schemaDescription}

Rules:
1. Only use tables and columns listed above. Do NOT invent new ones.
2. For aggregate queries (count, sum, average, max, min), use operation "AGGREGATE".
3. For regular row fetching, use operation "SELECT".
4. If the question cannot be answered from the available data, respond with JSON: {"error": "Cannot answer this question from available data"}
5. Return ONLY valid JSON. No markdown, no explanation, no code blocks.
6. For AGGREGATE operations, put the non-aggregated selected columns in "columns" and aggregation details in "aggregations".
7. Limit results to 50 rows maximum unless user asks for fewer.

Example for "show top 5 customers by total transaction amount":
{
  "table": "transactions",
  "operation": "AGGREGATE",
  "columns": ["customer_id"],
  "aggregations": [{"function": "SUM", "column": "amount", "alias": "total_amount"}],
  "groupBy": ["customer_id"],
  "orderBy": {"column": "total_amount", "direction": "DESC"},
  "limit": 5
}

Example for "show all branches":
{
  "table": "branches",
  "operation": "SELECT",
  "columns": ["id", "name", "city", "region"],
  "limit": 50
}

User question: "${question}"

Respond with JSON only:`;

  const result = await model.generateContent(prompt);
  const text = result.response.text().trim();

  // Strip markdown code fences if present
  const cleaned = text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error('LLM returned invalid JSON. Please rephrase your question.');
  }

  // Check if LLM signalled it cannot answer
  if (typeof parsed === 'object' && parsed !== null && 'error' in parsed) {
    throw new Error((parsed as { error: string }).error);
  }

  const validated = QueryPlanSchema.safeParse(parsed);
  if (!validated.success) {
    console.error('Query plan validation failed:', validated.error.flatten());
    throw new Error('Could not generate a valid query plan for this question. Please rephrase.');
  }

  return validated.data as QueryPlan;
}
