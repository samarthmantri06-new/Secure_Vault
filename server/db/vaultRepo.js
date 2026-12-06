export function createVaultRepo(pool) {
  return {
    async createVault(vaultId, ownerId, label = '') {
      const { rows } = await pool.query(
        'INSERT INTO vaults (vault_id, owner_id, label) VALUES ($1, $2, $3) RETURNING vault_id, owner_id, label, created_at',
        [vaultId, ownerId, label]
      );
      return rows[0];
    },

    async findById(vaultId) {
      const { rows } = await pool.query(
        'SELECT vault_id, owner_id, label, created_at FROM vaults WHERE vault_id = $1 LIMIT 1',
        [vaultId]
      );
      return rows[0] || null;
    },

    async listOwnedByUser(ownerId) {
      const { rows } = await pool.query(
        'SELECT vault_id, owner_id, label, created_at FROM vaults WHERE owner_id = $1 ORDER BY created_at DESC',
        [ownerId]
      );
      return rows;
    },

    async deleteVault(vaultId, ownerId) {
      const { rowCount } = await pool.query(
        'DELETE FROM vaults WHERE vault_id = $1 AND owner_id = $2',
        [vaultId, ownerId]
      );
      return rowCount > 0;
    },
  };
}
