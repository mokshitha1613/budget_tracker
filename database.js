import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, 'budget.db.json');

const DEFAULT_CATEGORIES = [
  { id: 1,  name: 'Salary',        type: 'income',  color: '#3B6D11' },
  { id: 2,  name: 'Freelance',     type: 'income',  color: '#97C459' },
  { id: 3,  name: 'Investment',    type: 'income',  color: '#639922' },
  { id: 4,  name: 'Food',          type: 'expense', color: '#A32D2D' },
  { id: 5,  name: 'Rent',          type: 'expense', color: '#A32D2D' },
  { id: 6,  name: 'Transport',     type: 'expense', color: '#185FA5' },
  { id: 7,  name: 'Entertainment', type: 'expense', color: '#E24B4A' },
  { id: 8,  name: 'Utilities',     type: 'expense', color: '#378ADD' },
  { id: 9,  name: 'Health',        type: 'expense', color: '#E24B4A' },
  { id: 10, name: 'Other',         type: 'expense', color: '#888780' },
];

// In-memory store
let db = {
  transactions: [],
  categories: [...DEFAULT_CATEGORIES],
  nextId: DEFAULT_CATEGORIES.length + 1,
};

// ─── Persistence ────────────────────────────────────────────────────────────

function saveDb() {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to save database:', err.message);
  }
}

export function initDb() {
  try {
    if (fs.existsSync(DB_PATH)) {
      const raw = fs.readFileSync(DB_PATH, 'utf-8');
      db = JSON.parse(raw);
    } else {
      saveDb(); // write defaults on first run
    }
    console.log('Database initialised');
  } catch (err) {
    console.error('Error initialising database:', err.message);
  }
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function byDateDesc(a, b) {
  return b.date.localeCompare(a.date);
}

// ─── Write operations ────────────────────────────────────────────────────────

export async function runAsync(sql, params = []) {
  const upper = sql.toUpperCase().trim();

  // INSERT transaction
  if (upper.startsWith('INSERT INTO TRANSACTIONS')) {
    const [description, amount, category, type, date] = params;
    const id = db.nextId++;
    db.transactions.push({
      id,
      description,
      amount: Number(amount),
      category,
      type,
      date,
      created_at: new Date().toISOString(),
    });
    saveDb();
    return { id, changes: 1 };
  }

  // INSERT OR IGNORE category
  if (upper.startsWith('INSERT OR IGNORE INTO CATEGORIES')) {
    const [name, type, color] = params;
    if (!db.categories.find((c) => c.name === name)) {
      const id = Math.max(...db.categories.map((c) => c.id), 0) + 1;
      db.categories.push({ id, name, type, color });
      saveDb();
      return { id, changes: 1 };
    }
    return { id: 0, changes: 0 };
  }

  // UPDATE transaction
  if (upper.startsWith('UPDATE TRANSACTIONS')) {
    const [description, amount, category, type, date, id] = params;
    const txn = db.transactions.find((t) => t.id === Number(id));
    if (!txn) return { id: Number(id), changes: 0 };
    Object.assign(txn, { description, amount: Number(amount), category, type, date });
    saveDb();
    return { id: txn.id, changes: 1 };
  }

  // DELETE transaction
  if (upper.startsWith('DELETE FROM TRANSACTIONS')) {
    const id = Number(params[0]);
    const before = db.transactions.length;
    db.transactions = db.transactions.filter((t) => t.id !== id);
    saveDb();
    return { id: 0, changes: before - db.transactions.length };
  }

  console.warn('runAsync: unrecognised SQL:', sql);
  return { id: 0, changes: 0 };
}

// ─── Read operations ─────────────────────────────────────────────────────────

export async function allAsync(sql, params = []) {
  const upper = sql.toUpperCase().trim();

  // All transactions
  if (upper.includes('SELECT * FROM TRANSACTIONS ORDER BY DATE DESC')) {
    return [...db.transactions].sort(byDateDesc);
  }

  // Transactions filtered by category
  if (upper.includes('FROM TRANSACTIONS WHERE CATEGORY')) {
    return db.transactions
      .filter((t) => t.category === params[0])
      .sort(byDateDesc);
  }

  // All categories
  if (upper.includes('FROM CATEGORIES')) {
    return [...db.categories];
  }

  // Stats grouped by type
  if (upper.includes('GROUP BY TYPE')) {
    const map = {};
    for (const t of db.transactions) {
      if (!map[t.type]) map[t.type] = { type: t.type, total: 0, count: 0 };
      map[t.type].total += t.amount;
      map[t.type].count += 1;
    }
    return Object.values(map);
  }

  // Stats grouped by category + type
  if (upper.includes('GROUP BY CATEGORY, TYPE')) {
    const map = {};
    for (const t of db.transactions) {
      const key = `${t.category}__${t.type}`;
      if (!map[key]) map[key] = { category: t.category, type: t.type, total: 0, count: 0 };
      map[key].total += t.amount;
      map[key].count += 1;
    }
    return Object.values(map).sort((a, b) => b.total - a.total);
  }

  console.warn('allAsync: unrecognised SQL:', sql);
  return [];
}

export async function getAsync(sql, params = []) {
  const rows = await allAsync(sql, params);
  return rows[0];
}
