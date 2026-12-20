const CONNECTION_STATUSES = ["connected", "revoked", "error"];

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      "google_calendar_connections",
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
        google_subject: { type: Sequelize.STRING(255), allowNull: false },
        google_email: { type: Sequelize.STRING(255), allowNull: false },
        refresh_token_encrypted: { type: Sequelize.TEXT, allowNull: false },
        granted_scopes: { type: Sequelize.TEXT, allowNull: false },
        connection_status: {
          type: Sequelize.ENUM(...CONNECTION_STATUSES),
          allowNull: false,
          defaultValue: "connected",
        },
        connected_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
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
    await queryInterface.addIndex("google_calendar_connections", ["user_id"], {
      name: "uk_google_connections_user_id",
      unique: true,
    });
    await queryInterface.addIndex("google_calendar_connections", ["google_subject"], {
      name: "uk_google_connections_google_subject",
      unique: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("google_calendar_connections");
  },
};
