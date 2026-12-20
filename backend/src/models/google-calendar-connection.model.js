export const CONNECTION_STATUSES = ["connected", "revoked", "error"];

export default function initGoogleCalendarConnection(sequelize, DataTypes) {
  return sequelize.define(
    "GoogleCalendarConnection",
    {
      id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, unique: true },
      google_subject: { type: DataTypes.STRING(255), allowNull: false, unique: true },
      google_email: { type: DataTypes.STRING(255), allowNull: false },
      refresh_token_encrypted: { type: DataTypes.TEXT, allowNull: false },
      granted_scopes: { type: DataTypes.TEXT, allowNull: false },
      connection_status: {
        type: DataTypes.ENUM(...CONNECTION_STATUSES),
        allowNull: false,
        defaultValue: "connected",
      },
      connected_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    },
    {
      tableName: "google_calendar_connections",
      createdAt: "created_at",
      updatedAt: "updated_at",
    }
  );
}
