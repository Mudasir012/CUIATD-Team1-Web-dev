import bcrypt from 'bcryptjs';
import db from './db.js';

/**
 * Repeatable seed/reset for the fixed portal.
 *
 * Only the password storage differs from the vulnerable portal: the same
 * synthetic accounts keep the same IDs, names, roles and emails, but each
 * password is stored as a bcrypt hash instead of plaintext.
 */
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

  const run = db.transaction(() => {
    for (const [id, username, plainPassword, role, displayName, email] of seedUsers) {
      const hash = bcrypt.hashSync(plainPassword, 10);
      upsert.run(id, username, hash, role, displayName, email);
    }
  });

  run();
}

seedDatabase();
console.log('Fixed portal database seeded with bcrypt password hashes (alice, bob, admin).');
