import { APPLICATION_STATUSES } from "./application.model.js";

export default function initApplicationStatusHistory(sequelize, DataTypes) {
  return sequelize.define(
    "ApplicationStatusHistory",
    {
      id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      application_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      old_status: { type: DataTypes.ENUM(...APPLICATION_STATUSES), allowNull: true },
      new_status: { type: DataTypes.ENUM(...APPLICATION_STATUSES), allowNull: false },
      changed_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    },
    {
      tableName: "application_status_history",
      timestamps: false,
    }
  );
}
