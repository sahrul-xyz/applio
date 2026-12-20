export default function initRefreshToken(sequelize, DataTypes) {
  return sequelize.define(
    "RefreshToken",
    {
      id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      token_hash: { type: DataTypes.STRING(255), allowNull: false, unique: true },
      expires_at: { type: DataTypes.DATE, allowNull: false },
      revoked_at: { type: DataTypes.DATE, allowNull: true },
    },
    {
      tableName: "refresh_tokens",
      createdAt: "created_at",
      updatedAt: false,
    }
  );
}
