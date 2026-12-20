module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      "oauth_states",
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
        state_hash: { type: Sequelize.STRING(255), allowNull: false },
        expires_at: { type: Sequelize.DATE, allowNull: false },
        used_at: { type: Sequelize.DATE, allowNull: true },
        created_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
        },
      },
      { engine: "InnoDB", charset: "utf8mb4", collate: "utf8mb4_unicode_ci" }
    );
    await queryInterface.addIndex("oauth_states", ["state_hash"], {
      name: "uk_oauth_states_state_hash",
      unique: true,
    });
    await queryInterface.addIndex("oauth_states", ["user_id"], {
      name: "idx_oauth_states_user_id",
    });
    await queryInterface.addIndex("oauth_states", ["expires_at"], {
      name: "idx_oauth_states_expires_at",
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("oauth_states");
  },
};
