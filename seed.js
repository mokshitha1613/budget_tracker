import { initDb, runAsync } from './database.js';

const SEED_TRANSACTIONS = [
  { description: 'Monthly salary',        amount: 85000, category: 'Salary',        type: 'income',  date: '2026-06-01' },
  { description: 'Apartment rent',        amount: 22000, category: 'Rent',          type: 'expense', date: '2026-06-02' },
  { description: 'Grocery run',           amount:  4500, category: 'Food',          type: 'expense', date: '2026-06-05' },
  { description: 'Freelance project',     amount: 15000, category: 'Freelance',     type: 'income',  date: '2026-06-07' },
  { description: 'Metro monthly pass',    amount:  1200, category: 'Transport',     type: 'expense', date: '2026-06-08' },
  { description: 'Electricity bill',      amount:  2800, category: 'Utilities',     type: 'expense', date: '2026-06-10' },
  { description: 'Dividend payout',       amount:  3500, category: 'Investment',    type: 'income',  date: '2026-05-15' },
  { description: 'Streaming subscriptions', amount: 800, category: 'Entertainment', type: 'expense', date: '2026-05-20' },
  { description: 'Doctor visit',          amount:  1500, category: 'Health',        type: 'expense', date: '2026-05-22' },
  { description: 'Monthly salary',        amount: 85000, category: 'Salary',        type: 'income',  date: '2026-05-01' },
  { description: 'Apartment rent',        amount: 22000, category: 'Rent',          type: 'expense', date: '2026-05-02' },
  { description: 'Weekend dining',        amount:  3200, category: 'Food',          type: 'expense', date: '2026-05-18' },
];

async function seed() {
  console.log('Seeding database...');
  initDb();

  for (const txn of SEED_TRANSACTIONS) {
    await runAsync(
      'INSERT INTO transactions (description, amount, category, type, date) VALUES (?, ?, ?, ?, ?)',
      [txn.description, txn.amount, txn.category, txn.type, txn.date]
    );
  }

  console.log(`✓ Seeded ${SEED_TRANSACTIONS.length} transactions`);
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
