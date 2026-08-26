import type { Database } from 'sql.js';
import { isTableAllowed, isColumnAllowed } from './schemaService.js';
import type { QueryPlan } from '../types/index.js';

/**
 * Validates all table/column references in the query plan against the whitelist.
 * Throws if any reference is not allowed.
 */
function validatePlan(plan: QueryPlan): void {
  if (!isTableAllowed(plan.table)) {
    throw new Error(`Table "${plan.table}" is not allowed.`);
  }

  for (const col of plan.columns) {
    if (!isColumnAllowed(plan.table, col)) {
      throw new Error(`Column "${col}" is not allowed on table "${plan.table}".`);
    }
  }

  if (plan.conditions) {
    for (const cond of plan.conditions) {
      if (!isColumnAllowed(plan.table, cond.column)) {
        throw new Error(`Condition column "${cond.column}" is not allowed on table "${plan.table}".`);
      }
    }
  }

  if (plan.groupBy) {
    for (const col of plan.groupBy) {
      if (!isColumnAllowed(plan.table, col)) {
        throw new Error(`GROUP BY column "${col}" is not allowed on table "${plan.table}".`);
      }
    }
  }

  if (plan.aggregations) {
    for (const agg of plan.aggregations) {
      if (agg.column !== '*' && !isColumnAllowed(plan.table, agg.column)) {
        throw new Error(`Aggregation column "${agg.column}" is not allowed on table "${plan.table}".`);
      }
      if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(agg.alias)) {
        throw new Error(`Invalid aggregation alias "${agg.alias}".`);
      }
    }
  }

  if (plan.orderBy) {
    const aggAliases = (plan.aggregations ?? []).map((a) => a.alias);
    const isWhitelisted = isColumnAllowed(plan.table, plan.orderBy.column);
    const isAggAlias = aggAliases.includes(plan.orderBy.column);
    if (!isWhitelisted && !isAggAlias) {
      throw new Error(`ORDER BY column "${plan.orderBy.column}" is not allowed.`);
    }
  }
}

/**
 * Builds a safe parameterized SQL query from the validated query plan.
 */
function buildSQL(plan: QueryPlan): { sql: string; params: (string | number | null)[] } {
  const params: (string | number | null)[] = [];

  const selectParts: string[] = [...plan.columns];

  if (plan.aggregations) {
    for (const agg of plan.aggregations) {
      const col = agg.column === '*' ? '*' : agg.column;
      selectParts.push(`${agg.function}(${col}) AS ${agg.alias}`);
    }
  }

  let sql = `SELECT ${selectParts.join(', ')} FROM ${plan.table}`;

  if (plan.conditions && plan.conditions.length > 0) {
    const whereParts = plan.conditions.map((cond) => {
      params.push(cond.operator === 'LIKE' ? `%${cond.value}%` : cond.value);
      return `${cond.column} ${cond.operator} ?`;
    });
    sql += ` WHERE ${whereParts.join(' AND ')}`;
  }

  if (plan.groupBy && plan.groupBy.length > 0) {
    sql += ` GROUP BY ${plan.groupBy.join(', ')}`;
  }

  if (plan.orderBy) {
    sql += ` ORDER BY ${plan.orderBy.column} ${plan.orderBy.direction}`;
  }

  sql += ` LIMIT ${plan.limit ?? 50}`;

  return { sql, params };
}

/**
 * Validates the plan, builds SQL, executes it, and returns typed rows.
 */
export function executeQuery(
  db: Database,
  plan: QueryPlan,
): { rows: Record<string, unknown>[]; columns: string[] } {
  validatePlan(plan);

  const { sql, params } = buildSQL(plan);
  console.log('[SQL]', sql, params);

  const result = db.exec(sql, params);

  if (result.length === 0) {
    return { rows: [], columns: [] };
  }

  const { columns, values } = result[0];

  const rows = values.map((row) => {
    const obj: Record<string, unknown> = {};
    columns.forEach((col, i) => {
      obj[col] = row[i];
    });
    return obj;
  });

  return { rows, columns };
}

/**
 * Builds a simple human-readable summary of the query results.
 */
export function buildAnswerText(
  plan: QueryPlan,
  rows: Record<string, unknown>[],
  columns: string[],
): string {
  if (rows.length === 0) {
    return 'No results found for your question.';
  }

  const tableName = plan.table.replace(/_/g, ' ');
  const count = rows.length;

  // Single aggregate row — inline values as plain text
  if (plan.operation === 'AGGREGATE' && rows.length === 1) {
    const parts = columns.map((col) => {
      const val = rows[0][col];
      const formattedVal =
        typeof val === 'number' ? Number(val.toFixed(2)).toLocaleString() : val;
      return `${col.replace(/_/g, ' ')}: ${formattedVal}`;
    });
    return parts.join(', ') + '.';
  }

  return `Found ${count} result${count !== 1 ? 's' : ''} from ${tableName}.`;
}
