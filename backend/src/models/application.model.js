export const JOB_TYPES = ["Full-time", "Part-time", "Internship", "Contract", "Freelance"];
export const APPLICATION_STATUSES = ["Wishlist", "Applied", "Interview", "Offered", "Rejected"];

export default function initApplication(sequelize, DataTypes) {
  return sequelize.define(
    "Application",
    {
      id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
      user_id: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false },
      company_name: { type: DataTypes.STRING(150), allowNull: false },
      job_position: { type: DataTypes.STRING(150), allowNull: false },
      job_type: { type: DataTypes.ENUM(...JOB_TYPES), allowNull: false },
      location: { type: DataTypes.STRING(150), allowNull: true },
      salary_min: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
      salary_max: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
      application_date: { type: DataTypes.DATEONLY, allowNull: false },
      job_url: { type: DataTypes.STRING(2048), allowNull: true },
      description: { type: DataTypes.TEXT, allowNull: true },
      status: {
        type: DataTypes.ENUM(...APPLICATION_STATUSES),
        allowNull: false,
        defaultValue: "Wishlist",
      },
    },
    {
      tableName: "applications",
      createdAt: "created_at",
      updatedAt: "updated_at",
    }
  );
}
