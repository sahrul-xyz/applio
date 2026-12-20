module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      "notes",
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
        content: { type: Sequelize.TEXT, allowNull: false },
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
    await queryInterface.addIndex("notes", ["application_id"], {
      name: "idx_notes_application_id",
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("notes");
  },
};
