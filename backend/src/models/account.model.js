export default function initAccount(sequelize, DataTypes) {
  return sequelize.define(
    "Account",
    {
      id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      account_id: { type: DataTypes.STRING(255), allowNull: false },
      provider_id: { type: DataTypes.STRING(255), allowNull: false },
      user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      access_token: { type: DataTypes.TEXT, allowNull: true },
      refresh_token: { type: DataTypes.TEXT, allowNull: true },
      id_token: { type: DataTypes.TEXT, allowNull: true },
      access_token_expires_at: { type: DataTypes.DATE, allowNull: true },
      refresh_token_expires_at: { type: DataTypes.DATE, allowNull: true },
      scope: { type: DataTypes.TEXT, allowNull: true },
      password: { type: DataTypes.TEXT, allowNull: true },
    },
    {
      tableName: "accounts",
      createdAt: "created_at",
      updatedAt: "updated_at",
    }
  );
}
