export default function initNote(sequelize, DataTypes) {
  return sequelize.define(
    "Note",
    {
      id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      application_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      content: { type: DataTypes.TEXT, allowNull: false },
    },
    {
      tableName: "notes",
      createdAt: "created_at",
      updatedAt: "updated_at",
    }
  );
}
