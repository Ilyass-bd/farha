CREATE TABLE IF NOT EXISTS farha_rentals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',
  item TEXT NOT NULL,
  day TEXT NOT NULL,
  phone TEXT NOT NULL,
  data TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS farha_rentals_item ON farha_rentals (item, status, day);
CREATE INDEX IF NOT EXISTS farha_rentals_phone ON farha_rentals (phone, created_at);
