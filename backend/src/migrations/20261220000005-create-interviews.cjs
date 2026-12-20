const INTERVIEW_TYPES = ["Online", "On-site"];
const SYNC_STATUSES = ["not_connected", "pending", "synced", "failed"];

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      "interviews",
      {
        id: {
          type: Sequelize.BIGINT.UNSIGNED,
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
        },
        application_id: {
          type: Sequelize.BIGINT.UNSIGNED,
          allowNull: false,
          references: { model: "applications", key: "id" },
          onDelete: "CASCADE",
          onUpdate: "CASCADE",
        },
        interview_date: { type: Sequelize.DATE, allowNull: false },
        duration_minutes: {
          type: Sequelize.SMALLINT.UNSIGNED,
          allowNull: false,
          defaultValue: 60,
        },
        interview_type: { type: Sequelize.ENUM(...INTERVIEW_TYPES), allowNull: false },
        location: { type: Sequelize.STRING(255), allowNull: true },
        meeting_url: { type: Sequelize.STRING(2048), allowNull: true },
        timezone: { type: Sequelize.STRING(64), allowNull: false, defaultValue: "UTC" },
        notes: { type: Sequelize.TEXT, allowNull: true },
        google_event_id: { type: Sequelize.STRING(255), allowNull: true },
        calendar_sync_status: {
          type: Sequelize.ENUM(...SYNC_STATUSES),
          allowNull: false,
          defaultValue: "not_connected",
        },
        last_calendar_sync_at: { type: Sequelize.DATE, allowNull: true },
        calendar_sync_error: { type: Sequelize.TEXT, allowNull: true },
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
    await queryInterface.addIndex("interviews", ["application_id"], {
      name: "idx_interviews_application_id",
    });
    await queryInterface.addIndex("interviews", ["interview_date"], {
      name: "idx_interviews_interview_date",
    });
    await queryInterface.addIndex("interviews", ["google_event_id"], {
      name: "uk_interviews_google_event_id",
      unique: true,
    });
    await queryInterface.addIndex("interviews", ["calendar_sync_status"], {
      name: "idx_interviews_calendar_sync_status",
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("interviews");
  },
};
