import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { generateQueryPlan } from '../services/llmService.js';
import { executeQuery, buildAnswerText } from '../services/sqlService.js';
import { getDb } from '../db/database.js';

const router = Router();

const QueryRequestSchema = z.object({
  question: z
    .string()
    .min(1, 'Question cannot be empty.')
    .max(1000, 'Question must be 1000 characters or fewer.'),
});

router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    // 1. Validate request body
    const parsed = QueryRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.errors[0].message });
      return;
    }

    const { question } = parsed.data;
    console.log('[Query]', question);

    // 2. Ask LLM to generate a query plan
    const plan = await generateQueryPlan(question);
    console.log('[Plan]', JSON.stringify(plan));

    // 3. Validate plan and execute against database
    const db = await getDb();
    const { rows, columns } = executeQuery(db, plan);

    // 4. Build simple text answer
    const answer = buildAnswerText(plan, rows, columns);

    res.json({
      answer,
      data: rows.length > 0 ? rows : undefined,
      columns: rows.length > 0 ? columns : undefined,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
