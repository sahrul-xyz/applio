export default function initOAuthState(sequelize, DataTypes) {
  return sequelize.define(
    "OAuthState",
    {
      id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      state_hash: { type: DataTypes.STRING(255), allowNull: false, unique: true },
      expires_at: { type: DataTypes.DATE, allowNull: false },
      used_at: { type: DataTypes.DATE, allowNull: true },
    },
    {
      tableName: "oauth_states",
      createdAt: "created_at",
      updatedAt: false,
    }
  );
}
