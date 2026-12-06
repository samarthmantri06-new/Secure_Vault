export function createAccessRepo(pool) {
  return {
    async grantAccess(vaultId, userId, grantedBy) {
      const { rows } = await pool.query(
        `INSERT INTO vault_access (vault_id, user_id, granted_by)
         VALUES ($1, $2, $3)
         ON CONFLICT (vault_id, user_id) DO NOTHING
         RETURNING id, vault_id, user_id, granted_by, created_at`,
        [vaultId, userId, grantedBy]
      );
      return rows[0] || null;
    },

    async revokeAccess(vaultId, userId) {
      const { rowCount } = await pool.query(
        'DELETE FROM vault_access WHERE vault_id = $1 AND user_id = $2',
        [vaultId, userId]
      );
      return rowCount > 0;
    },

    async listAllowedUsers(vaultId) {
      const { rows } = await pool.query(
        `SELECT u.id AS user_id, u.username, va.created_at AS granted_at
         FROM vault_access va
         JOIN users u ON u.id = va.user_id
         WHERE va.vault_id = $1
         ORDER BY va.created_at DESC`,
        [vaultId]
      );
      return rows;
    },

    async canUserAccessVault(vaultId, userId) {
      const { rows } = await pool.query(
        `SELECT 1
         FROM vaults v
         LEFT JOIN vault_access va ON va.vault_id = v.vault_id AND va.user_id = $2
         WHERE v.vault_id = $1 AND (v.owner_id = $2 OR va.user_id = $2)
         LIMIT 1`,
        [vaultId, userId]
      );
      return rows.length > 0;
    },
  };
}
