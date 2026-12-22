const Database = require("better-sqlite3");
const path = require("path");
const fs = require("fs");
const dbDir = path.join(__dirname, "data");
if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });
const db = new Database(path.join(dbDir, "sona.sqlite"));
db.pragma("journal_mode = WAL");
db.exec(`
CREATE TABLE IF NOT EXISTS users (
 id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL,
 phone TEXT, password TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'customer', created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS customer_profiles (
 id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
 phone TEXT DEFAULT '', user_id INTEGER, created_at TEXT DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(user_id) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS products (
 id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, category TEXT NOT NULL,
 description TEXT DEFAULT '', price REAL NOT NULL, compare_price REAL DEFAULT 0,
 stock INTEGER DEFAULT 0, image TEXT DEFAULT '', images TEXT DEFAULT '[]', featured INTEGER DEFAULT 0,
 active INTEGER DEFAULT 1, created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS site_content (content_key TEXT PRIMARY KEY, content_value TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS orders (
 id INTEGER PRIMARY KEY AUTOINCREMENT, order_code TEXT UNIQUE NOT NULL, user_id INTEGER,
 customer_name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL, address TEXT NOT NULL,
 city TEXT NOT NULL, state TEXT NOT NULL, pincode TEXT NOT NULL, subtotal REAL NOT NULL,
 shipping REAL NOT NULL, total REAL NOT NULL, payment_method TEXT NOT NULL,
 payment_status TEXT DEFAULT 'Pending', order_status TEXT DEFAULT 'Placed',
 payment_proof TEXT DEFAULT '', created_at TEXT DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(user_id) REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS order_items (
 id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER NOT NULL, product_id INTEGER,
 product_name TEXT NOT NULL, price REAL NOT NULL, quantity INTEGER NOT NULL,
 FOREIGN KEY(order_id) REFERENCES orders(id)
);
CREATE TABLE IF NOT EXISTS addresses (
 id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, label TEXT NOT NULL DEFAULT 'Other',
 recipient_name TEXT NOT NULL, phone TEXT NOT NULL, address TEXT NOT NULL, city TEXT NOT NULL,
 state TEXT NOT NULL, pincode TEXT NOT NULL, is_default INTEGER DEFAULT 0,
 created_at TEXT DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS reviews (
 id INTEGER PRIMARY KEY AUTOINCREMENT, product_id INTEGER NOT NULL, user_name TEXT NOT NULL,
 rating INTEGER NOT NULL, comment TEXT DEFAULT '', approved INTEGER NOT NULL DEFAULT 0, created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS order_returns (
 id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER NOT NULL, user_id INTEGER NOT NULL,
 reason TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'Requested', admin_note TEXT DEFAULT '',
 created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(order_id) REFERENCES orders(id), FOREIGN KEY(user_id) REFERENCES users(id)
);
`);
// Upgrade existing review tables safely; previously published reviews stay visible.
const reviewColumns = db.prepare("PRAGMA table_info(reviews)").all().map(column => column.name);
if (!reviewColumns.includes("approved")) {
 db.exec("ALTER TABLE reviews ADD COLUMN approved INTEGER NOT NULL DEFAULT 1");
}
// Add an explicit collection so identical category names (for example Earrings) never mix audiences.
const productColumns = db.prepare("PRAGMA table_info(products)").all().map(c => c.name);
if (!productColumns.includes("collection")) db.exec("ALTER TABLE products ADD COLUMN collection TEXT NOT NULL DEFAULT 'Women'");
const currentProductColumns = db.prepare("PRAGMA table_info(products)").all().map(c => c.name);
if (!currentProductColumns.includes("images")) db.exec("ALTER TABLE products ADD COLUMN images TEXT DEFAULT '[]'");
// Existing catalogue items predate collection separation and remain in the Women collection by default.
// Backfill customer profiles for accounts created before this upgrade.
db.prepare("INSERT OR IGNORE INTO customer_profiles(email,name,phone,user_id) SELECT email,name,COALESCE(phone,''),id FROM users WHERE role='customer'").run();
const count = db.prepare("SELECT COUNT(*) AS n FROM products").get().n;
if (!count) {
 const products = [
  ["Royal Kundan Necklace Set","Necklaces","Traditional kundan necklace set with matching earrings. Perfect for weddings and festive occasions.",3999,4999,12,"https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=900",1],
  ["Pearl Drop Earrings","Earrings","Elegant pearl drop earrings for celebrations and everyday styling.",1299,1599,24,"https://images.unsplash.com/photo-1630019852942-f89202989a59?w=900",1],
  ["Traditional Gold Bangles","Bangles","Classic gold-finish bangles with intricate detailing.",2499,2999,18,"https://images.unsplash.com/photo-1611652022419-a9419f74343d?w=900",1],
  ["Ruby Statement Ring","Rings","A statement ring with a ruby-colour centre stone.",999,1299,30,"https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=900",0],
  ["Pearl Choker Set","Sets","A graceful pearl choker set for special occasions.",2899,3499,9,"https://images.unsplash.com/photo-1617038220319-276d3cfab638?w=900",1],
  ["Temple Jhumka Earrings","Earrings","Traditional temple-inspired jhumkas with antique finish.",1499,1799,16,"https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=900",0],
  ["Floral Necklace","Necklaces","Lightweight floral necklace for festive styling.",2199,2599,11,"https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=900",0],
  ["Everyday Minimal Bracelet","Bangles","Minimal bracelet designed for comfortable daily wear.",799,999,35,"https://images.unsplash.com/photo-1573408301185-9146fe634ad0?w=900",0]
 ];
 const insert = db.prepare("INSERT INTO products(name,category,description,price,compare_price,stock,image,featured) VALUES(?,?,?,?,?,?,?,?)");
 const tx = db.transaction(rows => rows.forEach(p => insert.run(...p)));
 tx(products);
}
module.exports = db;
