PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;
PRAGMA busy_timeout = 5000;
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  name TEXT UNIQUE COLLATE NOCASE,
  password TEXT,
  role TEXT NOT NULL DEFAULT 'customer' CHECK(role IN ('customer','admin'))
);
CREATE TABLE IF NOT EXISTS sessions (
  key TEXT PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY,
  title TEXT UNIQUE NOT NULL,
  category TEXT NOT NULL,
  price INTEGER NOT NULL CHECK(price > 0),
  stock INTEGER NOT NULL CHECK(stock >= 0),
  image INTEGER NOT NULL,
  description TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  revision INTEGER NOT NULL DEFAULT 0
);
-- 图片 0 到 8 使用内置样图，上传的图片编号从 9 起，保留订单原图。
CREATE TABLE IF NOT EXISTS photos (
  id INTEGER PRIMARY KEY CHECK(id >= 9),
  mime TEXT NOT NULL,
  content BLOB NOT NULL
);
CREATE TABLE IF NOT EXISTS favorites (
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id),
  PRIMARY KEY(user_id, product_id)
);
CREATE TABLE IF NOT EXISTS cart (
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id),
  qty INTEGER NOT NULL CHECK(qty BETWEEN 1 AND 99),
  design TEXT NOT NULL DEFAULT '',
  PRIMARY KEY(user_id, product_id, design)
);
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  contact TEXT NOT NULL,
  phone TEXT NOT NULL,
  note TEXT NOT NULL,
  total INTEGER NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('待付款','待备货','待自提','已完成','已取消')),
  code TEXT NOT NULL,
  created INTEGER NOT NULL,
  updated INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS orders_user ON orders(user_id,created);
CREATE TABLE IF NOT EXISTS order_requests (
  user_id INTEGER REFERENCES users(id),
  token TEXT NOT NULL,
  order_id TEXT UNIQUE REFERENCES orders(id),
  PRIMARY KEY(user_id,token)
);
CREATE TABLE IF NOT EXISTS order_items (
  order_id TEXT REFERENCES orders(id),
  product_id INTEGER REFERENCES products(id),
  title TEXT NOT NULL,
  image INTEGER NOT NULL,
  price INTEGER NOT NULL,
  qty INTEGER NOT NULL CHECK(qty > 0),
  design TEXT NOT NULL DEFAULT '',
  PRIMARY KEY(order_id,product_id,design)
);
CREATE TABLE IF NOT EXISTS order_events (
  id INTEGER PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id),
  actor INTEGER REFERENCES users(id),
  message TEXT NOT NULL,
  created INTEGER NOT NULL
);
