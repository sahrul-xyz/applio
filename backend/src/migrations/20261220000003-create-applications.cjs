const JOB_TYPES = ["Full-time", "Part-time", "Internship", "Contract", "Freelance"];
const STATUSES = ["Wishlist", "Applied", "Interview", "Offered", "Rejected"];

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      "applications",
      {
        id: {
          type: Sequelize.BIGINT.UNSIGNED,
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
        },
        user_id: {
          type: Sequelize.BIGINT.UNSIGNED,
          allowNull: false,
          references: { model: "users", key: "id" },
          onDelete: "CASCADE",
          onUpdate: "CASCADE",
        },
        company_name: { type: Sequelize.STRING(150), allowNull: false },
        job_position: { type: Sequelize.STRING(150), allowNull: false },
        job_type: { type: Sequelize.ENUM(...JOB_TYPES), allowNull: false },
        location: { type: Sequelize.STRING(150), allowNull: true },
        salary_min: { type: Sequelize.DECIMAL(12, 2), allowNull: true },
        salary_max: { type: Sequelize.DECIMAL(12, 2), allowNull: true },
        application_date: { type: Sequelize.DATEONLY, allowNull: false },
        job_url: { type: Sequelize.STRING(2048), allowNull: true },
        description: { type: Sequelize.TEXT, allowNull: true },
        status: {
          type: Sequelize.ENUM(...STATUSES),
          allowNull: false,
          defaultValue: "Wishlist",
        },
        created_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
        },
        updated_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
        },
      },
      { engine: "InnoDB", charset: "utf8mb4", collate: "utf8mb4_unicode_ci" }
    );
    await queryInterface.addIndex("applications", ["user_id"], {
      name: "idx_applications_user_id",
    });
    await queryInterface.addIndex("applications", ["status"], {
      name: "idx_applications_status",
    });
    await queryInterface.addIndex("applications", ["application_date"], {
      name: "idx_applications_application_date",
    });
    await queryInterface.addIndex("applications", ["job_type"], {
      name: "idx_applications_job_type",
    });
    await queryInterface.addIndex("applications", ["user_id", "status", "application_date"], {
      name: "idx_applications_user_status_date",
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("applications");
  },
};
