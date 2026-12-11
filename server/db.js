import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { CONFIG } from './config.js'

let dbInstance = null

export function getDb() {
  if (dbInstance) return dbInstance

  const dir = path.dirname(CONFIG.dbPath)
  fs.mkdirSync(dir, { recursive: true })

  const db = new DatabaseSync(CONFIG.dbPath)
  db.exec('PRAGMA journal_mode = WAL;')
  db.exec('PRAGMA foreign_keys = ON;')

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('customer', 'seller', 'admin')),
      phone TEXT DEFAULT '',
      sector TEXT DEFAULT 'F-7 Jinnah Super',
      preferred_fulfillment TEXT DEFAULT 'delivery',
      seller_id TEXT DEFAULT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      short_label TEXT NOT NULL,
      description TEXT DEFAULT '',
      accent TEXT DEFAULT '',
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS subcategories (
      id TEXT PRIMARY KEY,
      category_id TEXT NOT NULL,
      label TEXT NOT NULL,
      types_json TEXT NOT NULL DEFAULT '[]',
      seasonal INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS sellers (
      id TEXT PRIMARY KEY,
      owner_user_id TEXT DEFAULT NULL,
      name TEXT NOT NULL,
      business_type TEXT NOT NULL,
      category TEXT NOT NULL,
      categories_json TEXT NOT NULL DEFAULT '[]',
      sector TEXT NOT NULL,
      address TEXT DEFAULT '',
      operating_hours TEXT DEFAULT '9:00 AM – 11:00 PM',
      rating REAL NOT NULL DEFAULT 4.7,
      review_count INTEGER NOT NULL DEFAULT 0,
      delivery_time_min INTEGER NOT NULL DEFAULT 25,
      pickup_time_min INTEGER NOT NULL DEFAULT 12,
      delivery_fee INTEGER NOT NULL DEFAULT 120,
      supports_delivery INTEGER NOT NULL DEFAULT 1,
      supports_pickup INTEGER NOT NULL DEFAULT 1,
      is_verified INTEGER NOT NULL DEFAULT 0,
      ai_highlight TEXT DEFAULT '',
      image TEXT DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      seller_id TEXT NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      subcategory TEXT NOT NULL,
      product_type TEXT DEFAULT '',
      price_pkr INTEGER NOT NULL,
      quantity_label TEXT NOT NULL,
      unit_value TEXT DEFAULT '',
      rating REAL NOT NULL DEFAULT 4.7,
      prep_time_min INTEGER NOT NULL DEFAULT 15,
      dietary TEXT DEFAULT 'Halal',
      in_stock INTEGER NOT NULL DEFAULT 1,
      stock_count INTEGER NOT NULL DEFAULT 25,
      ai_score INTEGER NOT NULL DEFAULT 90,
      attributes_json TEXT NOT NULL DEFAULT '{}',
      description TEXT DEFAULT '',
      image TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (seller_id) REFERENCES sellers(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS deals (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      seller_id TEXT NOT NULL,
      product_id TEXT NOT NULL,
      sector TEXT NOT NULL,
      original_price_pkr INTEGER NOT NULL,
      discounted_price_pkr INTEGER NOT NULL,
      discount_percent INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      is_demo_data INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      customer_id TEXT DEFAULT NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT DEFAULT '',
      seller_id TEXT NOT NULL,
      seller_name TEXT NOT NULL,
      sector TEXT NOT NULL,
      address_details TEXT DEFAULT '',
      fulfillment TEXT NOT NULL CHECK (fulfillment IN ('delivery', 'pickup')),
      payment_method TEXT NOT NULL DEFAULT 'Cash on Delivery',
      status TEXT NOT NULL DEFAULT 'New',
      eta_minutes INTEGER NOT NULL DEFAULT 25,
      subtotal_pkr INTEGER NOT NULL,
      delivery_fee_pkr INTEGER NOT NULL DEFAULT 0,
      discount_pkr INTEGER NOT NULL DEFAULT 0,
      total_pkr INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id TEXT NOT NULL,
      product_id TEXT NOT NULL,
      product_name TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price_pkr INTEGER NOT NULL,
      line_total_pkr INTEGER NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      user_name TEXT NOT NULL,
      seller_id TEXT NOT NULL,
      product_id TEXT DEFAULT NULL,
      rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
      comment TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS customer_addresses (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      label TEXT NOT NULL,
      sector TEXT NOT NULL,
      details TEXT NOT NULL,
      is_default INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS wishlists (
      user_id TEXT NOT NULL,
      product_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (user_id, product_id)
    );

    CREATE TABLE IF NOT EXISTS favorite_sellers (
      user_id TEXT NOT NULL,
      seller_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (user_id, seller_id)
    );

    CREATE TABLE IF NOT EXISTS automation_rules (
      id TEXT PRIMARY KEY,
      seller_id TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1,
      impact TEXT DEFAULT ''
    );

    CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);
    CREATE INDEX IF NOT EXISTS idx_orders_seller_id ON orders(seller_id);
    CREATE INDEX IF NOT EXISTS idx_orders_sector ON orders(sector);
    CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
    CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON order_items(product_id);
    CREATE INDEX IF NOT EXISTS idx_deals_active_cat ON deals(is_active, category);
  `)

  // Safe schema migration for Part 2 deals columns (preserves existing database records)
  const dealCols = new Set(
    db.prepare('PRAGMA table_info(deals)').all().map((c) => c.name)
  )
  const migrations = [
    ['offer_source', "TEXT DEFAULT 'restaurant'"],
    ['discount_type', "TEXT DEFAULT 'percentage'"],
    ['discount_value', 'INTEGER DEFAULT 0'],
    ['min_order_pkr', 'INTEGER DEFAULT 0'],
    ['max_discount_pkr', 'INTEGER DEFAULT NULL'],
    ['payment_method_rule', "TEXT DEFAULT 'any'"],
    ['bank_or_network', "TEXT DEFAULT ''"],
    ['eligible_cards_text', "TEXT DEFAULT ''"],
    ['valid_from', 'TEXT DEFAULT NULL'],
    ['valid_until', 'TEXT DEFAULT NULL'],
    ['terms', "TEXT DEFAULT ''"],
    ['stackable', 'INTEGER DEFAULT 0'],
  ]
  for (const [col, def] of migrations) {
    if (!dealCols.has(col)) {
      db.exec(`ALTER TABLE deals ADD COLUMN ${col} ${def};`)
    }
  }

  dbInstance = db
  return db
}
