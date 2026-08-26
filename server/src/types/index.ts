export interface QueryPlan {
  table: string;
  operation: 'SELECT' | 'AGGREGATE';
  columns: string[];
  aggregations?: Array<{
    function: 'COUNT' | 'SUM' | 'AVG' | 'MAX' | 'MIN';
    column: string;
    alias: string;
  }>;
  conditions?: Array<{
    column: string;
    operator: '=' | '!=' | '>' | '<' | '>=' | '<=' | 'LIKE';
    value: string | number;
  }>;
  groupBy?: string[];
  orderBy?: {
    column: string;
    direction: 'ASC' | 'DESC';
  };
  limit?: number;
}

export interface QueryResponse {
  answer: string;
  data?: Record<string, unknown>[];
  columns?: string[];
  error?: string;
}

export interface ApiError {
  error: string;
}
