export function createUserRepo(pool) {
  return {
    async createUser(username, passwordHash) {
      const { rows } = await pool.query(
        'INSERT INTO users (username, password_hash) VALUES ($1, $2) RETURNING id, username, created_at',
        [username, passwordHash]
      );
      return rows[0];
    },

    async findByUsername(username) {
      const { rows } = await pool.query(
        'SELECT id, username, password_hash, created_at FROM users WHERE username = $1 LIMIT 1',
        [username]
      );
      return rows[0] || null;
    },

    async findById(id) {
      const { rows } = await pool.query(
        'SELECT id, username, created_at FROM users WHERE id = $1 LIMIT 1',
        [id]
      );
      return rows[0] || null;
    },
  };
}
