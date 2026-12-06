export function createHistoryRepo(pool) {
  return {
    async record(userId, vaultId, action, filename) {
      await pool.query(
        'INSERT INTO history (user_id, vault_id, action, filename) VALUES ($1, $2, $3, $4)',
        [userId, vaultId, action, filename]
      );
    },

    async listForUser(userId, limit = 50) {
      const { rows } = await pool.query(
        'SELECT action, filename, vault_id, created_at FROM history WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2',
        [userId, limit]
      );
      return rows;
    },

    async countByAction(userId) {
      const { rows } = await pool.query(
        `SELECT
           COUNT(*) FILTER (WHERE action = 'Encrypt')::int AS encrypt_count,
           COUNT(*) FILTER (WHERE action = 'Decrypt')::int AS decrypt_count
         FROM history
         WHERE user_id = $1`,
        [userId]
      );
      return rows[0] || { encrypt_count: 0, decrypt_count: 0 };
    },
  };
}
