module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("users", "email_verified", {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    });
    await queryInterface.addColumn("users", "image", {
      type: Sequelize.TEXT,
      allowNull: true,
    });
    await queryInterface.changeColumn("users", "password", {
      type: Sequelize.STRING(255),
      allowNull: true,
    });
    await queryInterface.sequelize.query("UPDATE users SET email_verified = 1");

    await queryInterface.createTable(
      "accounts",
      {
        id: {
          type: Sequelize.BIGINT.UNSIGNED,
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
        },
        account_id: { type: Sequelize.STRING(255), allowNull: false },
        provider_id: { type: Sequelize.STRING(255), allowNull: false },
        user_id: {
          type: Sequelize.BIGINT.UNSIGNED,
          allowNull: false,
          references: { model: "users", key: "id" },
          onDelete: "CASCADE",
          onUpdate: "CASCADE",
        },
        access_token: { type: Sequelize.TEXT, allowNull: true },
        refresh_token: { type: Sequelize.TEXT, allowNull: true },
        id_token: { type: Sequelize.TEXT, allowNull: true },
        access_token_expires_at: { type: Sequelize.DATE, allowNull: true },
        refresh_token_expires_at: { type: Sequelize.DATE, allowNull: true },
        scope: { type: Sequelize.TEXT, allowNull: true },
        password: { type: Sequelize.TEXT, allowNull: true },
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
    await queryInterface.addIndex("accounts", ["user_id"], {
      name: "idx_accounts_user_id",
    });
    await queryInterface.addIndex("accounts", ["provider_id", "account_id"], {
      name: "uk_accounts_provider_account",
      unique: true,
    });

    await queryInterface.createTable(
      "sessions",
      {
        id: {
          type: Sequelize.BIGINT.UNSIGNED,
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
        },
        expires_at: { type: Sequelize.DATE, allowNull: false },
        token: { type: Sequelize.STRING(255), allowNull: false },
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
        ip_address: { type: Sequelize.TEXT, allowNull: true },
        user_agent: { type: Sequelize.TEXT, allowNull: true },
        user_id: {
          type: Sequelize.BIGINT.UNSIGNED,
          allowNull: false,
          references: { model: "users", key: "id" },
          onDelete: "CASCADE",
          onUpdate: "CASCADE",
        },
      },
      { engine: "InnoDB", charset: "utf8mb4", collate: "utf8mb4_unicode_ci" }
    );
    await queryInterface.addIndex("sessions", ["token"], {
      name: "uk_sessions_token",
      unique: true,
    });
    await queryInterface.addIndex("sessions", ["user_id"], {
      name: "idx_sessions_user_id",
    });

    await queryInterface.createTable(
      "verifications",
      {
        id: {
          type: Sequelize.BIGINT.UNSIGNED,
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
        },
        identifier: { type: Sequelize.STRING(255), allowNull: false },
        value: { type: Sequelize.TEXT, allowNull: false },
        expires_at: { type: Sequelize.DATE, allowNull: false },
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
    await queryInterface.addIndex("verifications", ["identifier"], {
      name: "idx_verifications_identifier",
    });

    await queryInterface.sequelize.query(
      `INSERT INTO accounts (account_id, provider_id, user_id, password, created_at, updated_at)
       SELECT CAST(id AS CHAR), 'credential', id, password, created_at, updated_at FROM users`
    );
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable("verifications");
    await queryInterface.dropTable("sessions");
    await queryInterface.dropTable("accounts");
    await queryInterface.changeColumn("users", "password", {
      type: Sequelize.STRING(255),
      allowNull: false,
    });
    await queryInterface.removeColumn("users", "image");
    await queryInterface.removeColumn("users", "email_verified");
  },
};
