const express = require('express');
const path = require('path');
const rateLimit = require('express-rate-limit');
const { initDatabase } = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

const db = initDatabase();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', apiLimiter);

// GET all products (with optional search/filter)
app.get('/api/products', (req, res) => {
  const { search, category } = req.query;
  let query = 'SELECT * FROM products';
  const params = [];

  const conditions = [];
  if (search) {
    conditions.push('(name LIKE ? OR description LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }
  if (category) {
    conditions.push('category = ?');
    params.push(category);
  }
  if (conditions.length) query += ' WHERE ' + conditions.join(' AND ');
  query += ' ORDER BY name ASC';

  res.json(db.prepare(query).all(...params));
});

// GET categories list
app.get('/api/categories', (req, res) => {
  const rows = db.prepare('SELECT DISTINCT category FROM products ORDER BY category ASC').all();
  res.json(rows.map(r => r.category));
});

// POST create product
app.post('/api/products', (req, res) => {
  const { name, category, quantity, unit, price, description } = req.body;
  if (!name || !category || quantity == null || !unit || price == null) {
    return res.status(400).json({ error: 'name, category, quantity, unit and price are required' });
  }
  const result = db.prepare(
    'INSERT INTO products (name, category, quantity, unit, price, description) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(name.trim(), category.trim(), parseInt(quantity), unit.trim(), parseFloat(price), (description || '').trim());

  res.status(201).json(db.prepare('SELECT * FROM products WHERE id = ?').get(result.lastInsertRowid));
});

// PATCH update quantity
app.patch('/api/products/:id/quantity', (req, res) => {
  const { id } = req.params;
  const { quantity } = req.body;
  if (quantity == null || isNaN(parseInt(quantity))) {
    return res.status(400).json({ error: 'quantity is required and must be a number' });
  }
  const qty = parseInt(quantity);
  if (qty < 0) return res.status(400).json({ error: 'quantity cannot be negative' });

  const info = db.prepare('UPDATE products SET quantity = ? WHERE id = ?').run(qty, id);
  if (info.changes === 0) return res.status(404).json({ error: 'Product not found' });

  res.json(db.prepare('SELECT * FROM products WHERE id = ?').get(id));
});

// PUT update product
app.put('/api/products/:id', (req, res) => {
  const { id } = req.params;
  const { name, category, quantity, unit, price, description } = req.body;
  if (!name || !category || quantity == null || !unit || price == null) {
    return res.status(400).json({ error: 'name, category, quantity, unit and price are required' });
  }
  const info = db.prepare(
    'UPDATE products SET name=?, category=?, quantity=?, unit=?, price=?, description=? WHERE id=?'
  ).run(name.trim(), category.trim(), parseInt(quantity), unit.trim(), parseFloat(price), (description || '').trim(), id);

  if (info.changes === 0) return res.status(404).json({ error: 'Product not found' });
  res.json(db.prepare('SELECT * FROM products WHERE id = ?').get(id));
});

// DELETE product
app.delete('/api/products/:id', (req, res) => {
  const { id } = req.params;
  const info = db.prepare('DELETE FROM products WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'Product not found' });
  res.status(204).end();
});

app.listen(PORT, () => {
  console.log(`Inventory app running at http://localhost:${PORT}`);
});

module.exports = app;
