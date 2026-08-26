import initSqlJs, { Database } from 'sql.js';
import fs from 'fs';
import path from 'path';

const DB_PATH = process.env.DB_PATH || path.join(process.cwd(), 'banking.db');

let dbInstance: Database | null = null;

function saveDb(db: Database): void {
  const data = db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

export async function getDb(): Promise<Database> {
  if (dbInstance) return dbInstance;

  const SQL = await initSqlJs();

  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    dbInstance = new SQL.Database(fileBuffer);
  } else {
    dbInstance = new SQL.Database();
    initSchema(dbInstance);
    seedData(dbInstance);
    saveDb(dbInstance);
  }

  return dbInstance;
}

function initSchema(db: Database): void {
  db.run(`
    CREATE TABLE IF NOT EXISTS branches (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      city TEXT NOT NULL,
      region TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      segment TEXT NOT NULL,
      branch_id INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (branch_id) REFERENCES branches(id)
    );

    CREATE TABLE IF NOT EXISTS onboarding_applications (
      id INTEGER PRIMARY KEY,
      customer_id INTEGER NOT NULL,
      status TEXT NOT NULL,
      segment TEXT NOT NULL,
      applied_at TEXT NOT NULL,
      decided_at TEXT,
      FOREIGN KEY (customer_id) REFERENCES customers(id)
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY,
      customer_id INTEGER NOT NULL,
      type TEXT NOT NULL,
      amount REAL NOT NULL,
      transaction_date TEXT NOT NULL,
      FOREIGN KEY (customer_id) REFERENCES customers(id)
    );
  `);
}

function seedData(db: Database): void {
  console.log('[DB] Seeding sample banking data...');

  // Branches
  const branches = [
    [1, 'Mumbai Main', 'Mumbai', 'West'],
    [2, 'Delhi Central', 'Delhi', 'North'],
    [3, 'Bengaluru Tech Park', 'Bengaluru', 'South'],
    [4, 'Chennai Marina', 'Chennai', 'South'],
    [5, 'Kolkata East', 'Kolkata', 'East'],
    [6, 'Pune Camp', 'Pune', 'West'],
    [7, 'Hyderabad Hitech', 'Hyderabad', 'South'],
    [8, 'Ahmedabad CG Road', 'Ahmedabad', 'West'],
    [9, 'Jaipur Pink City', 'Jaipur', 'North'],
    [10, 'Lucknow Hazratganj', 'Lucknow', 'North'],
  ];
  for (const b of branches) {
    db.run('INSERT INTO branches (id, name, city, region) VALUES (?, ?, ?, ?)', b);
  }

  // Customers
  const firstNames = [
    'Amit', 'Priya', 'Rahul', 'Sneha', 'Vikram', 'Anjali', 'Kiran', 'Deepak', 'Meena', 'Suresh',
    'Pooja', 'Arjun', 'Nisha', 'Rajesh', 'Sunita', 'Arun', 'Kavita', 'Manoj', 'Rekha', 'Sanjay',
    'Geeta', 'Rohit', 'Pallavi', 'Dinesh', 'Usha', 'Vinod', 'Shweta', 'Harish', 'Anita', 'Nikhil',
    'Ritu', 'Sunil', 'Manisha', 'Ajay', 'Lata', 'Pankaj', 'Sarla', 'Ashok', 'Nandita', 'Ramesh',
    'Sarita', 'Bharat', 'Kamla', 'Santosh', 'Sunila', 'Ganesh', 'Poonam', 'Naresh', 'Alka', 'Dev',
  ];
  const lastNames = ['Sharma', 'Verma', 'Patel', 'Singh', 'Kumar', 'Mehta', 'Joshi', 'Gupta', 'Rao', 'Nair'];
  const segments = ['Retail', 'SME', 'Corporate'];

  const customers: Array<{ id: number; segment: string }> = [];
  for (let i = 1; i <= 50; i++) {
    const name = `${firstNames[i - 1]} ${lastNames[(i - 1) % lastNames.length]}`;
    const segment = segments[i % 3];
    const branchId = (i % 10) + 1;
    const year = 2022 + (i % 3);
    const month = String((i % 12) + 1).padStart(2, '0');
    const day = String((i % 28) + 1).padStart(2, '0');
    db.run('INSERT INTO customers (id, name, segment, branch_id, created_at) VALUES (?, ?, ?, ?, ?)', [
      i, name, segment, branchId, `${year}-${month}-${day}`,
    ]);
    customers.push({ id: i, segment });
  }

  // Onboarding applications (~100)
  const statuses = ['Approved', 'Rejected', 'Pending'];
  let appId = 1;
  for (const cust of customers) {
    const numApps = cust.id % 3 === 0 ? 3 : cust.id % 2 === 0 ? 2 : 1;
    for (let j = 0; j < numApps; j++) {
      const status = statuses[(appId + j) % 3];
      const year = 2023 + (appId % 2);
      const month = String((appId % 12) + 1).padStart(2, '0');
      const day = String((appId % 28) + 1).padStart(2, '0');
      const appliedAt = `${year}-${month}-${day}`;
      const decidedAt =
        status !== 'Pending'
          ? `${year}-${month}-${String(Math.min(parseInt(day) + 5, 28)).padStart(2, '0')}`
          : null;
      db.run(
        'INSERT INTO onboarding_applications (id, customer_id, status, segment, applied_at, decided_at) VALUES (?, ?, ?, ?, ?, ?)',
        [appId++, cust.id, status, cust.segment, appliedAt, decidedAt],
      );
    }
  }

  // Transactions (~200)
  const txTypes = ['Credit', 'Debit'];
  const amounts = [5000, 12000, 3500, 75000, 25000, 8000, 150000, 45000, 2200, 18000,
    500, 90000, 33000, 6700, 250000, 11000, 4400, 67000, 29000, 55000];
  for (let i = 1; i <= 200; i++) {
    const customerId = (i % 50) + 1;
    const type = txTypes[i % 2];
    const amount = amounts[i % amounts.length];
    const year = 2023 + (i % 2);
    const month = String((i % 12) + 1).padStart(2, '0');
    const day = String((i % 28) + 1).padStart(2, '0');
    db.run('INSERT INTO transactions (id, customer_id, type, amount, transaction_date) VALUES (?, ?, ?, ?, ?)', [
      i, customerId, type, amount, `${year}-${month}-${day}`,
    ]);
  }

  console.log('[DB] Seeding complete.');
}
