export const INTERVIEW_TYPES = ["Online", "On-site"];
export const CALENDAR_SYNC_STATUSES = ["not_connected", "pending", "synced", "failed"];

export default function initInterview(sequelize, DataTypes) {
  return sequelize.define(
    "Interview",
    {
      id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      application_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      interview_date: { type: DataTypes.DATE, allowNull: false },
      duration_minutes: {
        type: DataTypes.SMALLINT.UNSIGNED,
        allowNull: false,
        defaultValue: 60,
      },
      interview_type: { type: DataTypes.ENUM(...INTERVIEW_TYPES), allowNull: false },
      location: { type: DataTypes.STRING(255), allowNull: true },
      meeting_url: { type: DataTypes.STRING(2048), allowNull: true },
      timezone: { type: DataTypes.STRING(64), allowNull: false, defaultValue: "UTC" },
      notes: { type: DataTypes.TEXT, allowNull: true },
      google_event_id: { type: DataTypes.STRING(255), allowNull: true, unique: true },
      calendar_sync_status: {
        type: DataTypes.ENUM(...CALENDAR_SYNC_STATUSES),
        allowNull: false,
        defaultValue: "not_connected",
      },
      last_calendar_sync_at: { type: DataTypes.DATE, allowNull: true },
      calendar_sync_error: { type: DataTypes.TEXT, allowNull: true },
    },
    {
      tableName: "interviews",
      createdAt: "created_at",
      updatedAt: "updated_at",
    }
  );
}
