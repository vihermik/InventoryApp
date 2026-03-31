const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, 'inventory.db');

function initDatabase() {
  const db = new Database(DB_PATH);

  db.pragma('journal_mode = WAL');

  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 0,
      unit TEXT NOT NULL DEFAULT 'pcs',
      price REAL NOT NULL DEFAULT 0,
      description TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  const count = db.prepare('SELECT COUNT(*) as c FROM products').get().c;
  if (count === 0) {
    const insert = db.prepare(`
      INSERT INTO products (name, category, quantity, unit, price, description)
      VALUES (@name, @category, @quantity, @unit, @price, @description)
    `);

    const seed = db.transaction(() => {
      const products = [
        { name: 'Laptop Pro 15"', category: 'Electronics', quantity: 12, unit: 'pcs', price: 1299.99, description: 'High-performance laptop for professionals' },
        { name: 'Wireless Mouse', category: 'Electronics', quantity: 45, unit: 'pcs', price: 29.99, description: 'Ergonomic wireless mouse with long battery life' },
        { name: 'USB-C Hub', category: 'Electronics', quantity: 30, unit: 'pcs', price: 49.99, description: '7-in-1 USB-C hub with HDMI and SD card reader' },
        { name: 'Mechanical Keyboard', category: 'Electronics', quantity: 18, unit: 'pcs', price: 89.99, description: 'Tactile mechanical keyboard with RGB lighting' },
        { name: 'Monitor 27" 4K', category: 'Electronics', quantity: 8, unit: 'pcs', price: 499.99, description: 'Ultra-sharp 4K IPS display monitor' },
        { name: 'Office Chair', category: 'Furniture', quantity: 15, unit: 'pcs', price: 249.99, description: 'Ergonomic office chair with lumbar support' },
        { name: 'Standing Desk', category: 'Furniture', quantity: 6, unit: 'pcs', price: 399.99, description: 'Height-adjustable electric standing desk' },
        { name: 'Desk Lamp', category: 'Furniture', quantity: 25, unit: 'pcs', price: 39.99, description: 'LED desk lamp with adjustable color temperature' },
        { name: 'Notebook A4', category: 'Stationery', quantity: 200, unit: 'pcs', price: 4.99, description: 'Ruled A4 notebook, 100 pages' },
        { name: 'Ballpoint Pens (Box)', category: 'Stationery', quantity: 80, unit: 'box', price: 9.99, description: 'Box of 20 blue ballpoint pens' },
        { name: 'Sticky Notes', category: 'Stationery', quantity: 150, unit: 'pack', price: 3.49, description: 'Pack of 100 yellow sticky notes' },
        { name: 'Printer Paper A4', category: 'Stationery', quantity: 50, unit: 'ream', price: 7.99, description: '500-sheet ream of A4 printer paper' },
        { name: 'Hand Sanitizer 500ml', category: 'Hygiene', quantity: 60, unit: 'pcs', price: 5.99, description: 'Alcohol-based hand sanitizer' },
        { name: 'Disinfectant Wipes', category: 'Hygiene', quantity: 40, unit: 'pack', price: 8.49, description: 'Pack of 80 antibacterial surface wipes' },
        { name: 'Face Masks (50pk)', category: 'Hygiene', quantity: 35, unit: 'pack', price: 12.99, description: 'Disposable 3-layer face masks' },
        { name: 'Coffee Beans 1kg', category: 'Kitchen', quantity: 22, unit: 'bag', price: 18.99, description: 'Premium arabica coffee beans, medium roast' },
        { name: 'Electric Kettle', category: 'Kitchen', quantity: 10, unit: 'pcs', price: 34.99, description: 'Stainless steel 1.7L electric kettle' },
        { name: 'Reusable Water Bottle', category: 'Kitchen', quantity: 55, unit: 'pcs', price: 19.99, description: 'Insulated stainless steel bottle, 750ml' },
        { name: 'Whiteboard 90x120', category: 'Furniture', quantity: 5, unit: 'pcs', price: 89.99, description: 'Magnetic whiteboard with aluminium frame' },
        { name: 'HDMI Cable 2m', category: 'Electronics', quantity: 38, unit: 'pcs', price: 12.99, description: 'High-speed HDMI 2.1 cable, 2 metres' },
      ];
      for (const p of products) insert.run(p);
    });
    seed();
  }

  return db;
}

module.exports = { initDatabase };
