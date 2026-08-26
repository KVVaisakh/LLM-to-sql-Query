// Defines the allowed schema for LLM-generated query plans.
// This is the single source of truth for what the LLM can query.

export interface ColumnDef {
  type: 'TEXT' | 'INTEGER' | 'REAL';
  description: string;
}

export interface TableDef {
  description: string;
  columns: Record<string, ColumnDef>;
}

export const ALLOWED_SCHEMA: Record<string, TableDef> = {
  customers: {
    description: 'Bank customers with their segment classification',
    columns: {
      id: { type: 'INTEGER', description: 'Primary key' },
      name: { type: 'TEXT', description: 'Customer full name' },
      segment: { type: 'TEXT', description: 'Customer segment: Retail, SME, or Corporate' },
      branch_id: { type: 'INTEGER', description: 'Foreign key to branches table' },
      created_at: { type: 'TEXT', description: 'Date customer was created (YYYY-MM-DD)' },
    },
  },
  branches: {
    description: 'Bank branches with location information',
    columns: {
      id: { type: 'INTEGER', description: 'Primary key' },
      name: { type: 'TEXT', description: 'Branch name' },
      city: { type: 'TEXT', description: 'City where branch is located' },
      region: { type: 'TEXT', description: 'Region: North, South, East, West' },
    },
  },
  onboarding_applications: {
    description: 'Customer onboarding applications and their approval status',
    columns: {
      id: { type: 'INTEGER', description: 'Primary key' },
      customer_id: { type: 'INTEGER', description: 'Foreign key to customers table' },
      status: { type: 'TEXT', description: 'Application status: Approved, Rejected, or Pending' },
      segment: { type: 'TEXT', description: 'Customer segment at time of application' },
      applied_at: { type: 'TEXT', description: 'Date application was submitted (YYYY-MM-DD)' },
      decided_at: { type: 'TEXT', description: 'Date decision was made (YYYY-MM-DD), nullable' },
    },
  },
  transactions: {
    description: 'Customer financial transactions',
    columns: {
      id: { type: 'INTEGER', description: 'Primary key' },
      customer_id: { type: 'INTEGER', description: 'Foreign key to customers table' },
      type: { type: 'TEXT', description: 'Transaction type: Credit or Debit' },
      amount: { type: 'REAL', description: 'Transaction amount in INR' },
      transaction_date: { type: 'TEXT', description: 'Date of transaction (YYYY-MM-DD)' },
    },
  },
};

/**
 * Validates that a table name is allowed.
 */
export function isTableAllowed(table: string): boolean {
  return table in ALLOWED_SCHEMA;
}

/**
 * Validates that a column belongs to the specified table.
 */
export function isColumnAllowed(table: string, column: string): boolean {
  if (!isTableAllowed(table)) return false;
  // Allow aliases (column names that contain spaces or are result of aggregations)
  // For aggregation aliases we skip validation
  return column in ALLOWED_SCHEMA[table].columns;
}

/**
 * Builds a schema description string to include in the LLM prompt.
 */
export function getSchemaDescription(): string {
  const lines: string[] = ['Available database tables and columns:\n'];

  for (const [tableName, tableDef] of Object.entries(ALLOWED_SCHEMA)) {
    lines.push(`Table: ${tableName}`);
    lines.push(`  Description: ${tableDef.description}`);
    lines.push('  Columns:');
    for (const [colName, colDef] of Object.entries(tableDef.columns)) {
      lines.push(`    - ${colName} (${colDef.type}): ${colDef.description}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}
