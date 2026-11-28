import db from './db.js';

export function seedDatabase() {
  const upsert = db.prepare(`
    INSERT INTO users (id, username, password, role, display_name, email)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      username = excluded.username,
      password = excluded.password,
      role = excluded.role,
      display_name = excluded.display_name,
      email = excluded.email
  `);

  const seedUsers = [
    [1, 'alice', 'Alice123', 'user', 'Alice Morgan', 'alice@company.local'],
    [2, 'bob', 'Bob123', 'user', 'Bob Carter', 'bob@company.local'],
    [3, 'admin', 'Admin123', 'admin', 'System Administrator', 'admin@company.local'],
  ];

  db.exec('BEGIN');
  try {
    for (const user of seedUsers) {
      upsert.run(...user);
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

seedDatabase();
console.log('Vulnerable portal database seeded (alice, bob, admin).');
