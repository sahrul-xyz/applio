const STATUSES = ["Wishlist", "Applied", "Interview", "Offered", "Rejected"];

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      "application_status_history",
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
        old_status: { type: Sequelize.ENUM(...STATUSES), allowNull: true },
        new_status: { type: Sequelize.ENUM(...STATUSES), allowNull: false },
        changed_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
        },
      },
      { engine: "InnoDB", charset: "utf8mb4", collate: "utf8mb4_unicode_ci" }
    );
    await queryInterface.addIndex("application_status_history", ["application_id"], {
      name: "idx_status_history_application_id",
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("application_status_history");
  },
};
