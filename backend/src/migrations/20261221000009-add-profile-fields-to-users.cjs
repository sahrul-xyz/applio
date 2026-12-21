module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn("users", "about", {
      type: Sequelize.TEXT,
      allowNull: true,
      after: "password",
    });
    await queryInterface.addColumn("users", "interests", {
      type: Sequelize.TEXT,
      allowNull: true,
      after: "about",
    });
    await queryInterface.addColumn("users", "education", {
      type: Sequelize.TEXT,
      allowNull: true,
      after: "interests",
    });
    await queryInterface.addColumn("users", "skills", {
      type: Sequelize.TEXT,
      allowNull: true,
      after: "education",
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn("users", "skills");
    await queryInterface.removeColumn("users", "education");
    await queryInterface.removeColumn("users", "interests");
    await queryInterface.removeColumn("users", "about");
  },
};
