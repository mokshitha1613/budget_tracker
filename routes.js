import express from 'express';
import { runAsync, getAsync, allAsync } from './database.js';

const router = express.Router();

// ─── Transactions ─────────────────────────────────────────────────────────────

// GET /api/transactions
router.get('/transactions', async (req, res) => {
  try {
    const transactions = await allAsync(
      'SELECT * FROM transactions ORDER BY date DESC'
    );
    res.json(transactions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/transactions/:category
router.get('/transactions/:category', async (req, res) => {
  try {
    const transactions = await allAsync(
      'SELECT * FROM transactions WHERE category = ? ORDER BY date DESC',
      [req.params.category]
    );
    res.json(transactions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/transactions
router.post('/transactions', async (req, res) => {
  const { description, amount, category, type, date } = req.body;

  if (!description || amount === undefined || !category || !type || !date) {
    return res.status(400).json({ error: 'Missing required fields: description, amount, category, type, date' });
  }

  const parsedAmount = Number(amount);
  if (isNaN(parsedAmount) || parsedAmount <= 0) {
    return res.status(400).json({ error: 'amount must be a positive number' });
  }

  if (!['income', 'expense'].includes(type)) {
    return res.status(400).json({ error: 'type must be "income" or "expense"' });
  }

  try {
    const result = await runAsync(
      'INSERT INTO transactions (description, amount, category, type, date) VALUES (?, ?, ?, ?, ?)',
      [description, parsedAmount, category, type, date]
    );
    res.status(201).json({ id: result.id, message: 'Transaction added' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/transactions/:id
router.put('/transactions/:id', async (req, res) => {
  const id = Number(req.params.id);
  const { description, amount, category, type, date } = req.body;

  if (!description || amount === undefined || !category || !type || !date) {
    return res.status(400).json({ error: 'Missing required fields: description, amount, category, type, date' });
  }

  const parsedAmount = Number(amount);
  if (isNaN(parsedAmount) || parsedAmount <= 0) {
    return res.status(400).json({ error: 'amount must be a positive number' });
  }

  if (!['income', 'expense'].includes(type)) {
    return res.status(400).json({ error: 'type must be "income" or "expense"' });
  }

  try {
    const result = await runAsync(
      'UPDATE transactions SET description = ?, amount = ?, category = ?, type = ?, date = ? WHERE id = ?',
      [description, parsedAmount, category, type, date, id]
    );
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Transaction not found' });
    }
    res.json({ message: 'Transaction updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/transactions/:id
router.delete('/transactions/:id', async (req, res) => {
  const id = Number(req.params.id);
  try {
    const result = await runAsync('DELETE FROM transactions WHERE id = ?', [id]);
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Transaction not found' });
    }
    res.json({ message: 'Transaction deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Categories ───────────────────────────────────────────────────────────────

// GET /api/categories
router.get('/categories', async (req, res) => {
  try {
    const categories = await allAsync('SELECT * FROM categories');
    res.json(categories);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Statistics ───────────────────────────────────────────────────────────────

// GET /api/stats
router.get('/stats', async (req, res) => {
  try {
    const stats = await allAsync(`
      SELECT type, COALESCE(SUM(amount), 0) as total, COUNT(*) as count
      FROM transactions
      GROUP BY type
    `);
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/stats/category
router.get('/stats/category', async (req, res) => {
  try {
    const stats = await allAsync(`
      SELECT category, type, COALESCE(SUM(amount), 0) as total, COUNT(*) as count
      FROM transactions
      GROUP BY category, type
      ORDER BY total DESC
    `);
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
