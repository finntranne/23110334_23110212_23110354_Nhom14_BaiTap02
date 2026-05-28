"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    try {
      await queryInterface.addColumn("courses", "views", {
        type: Sequelize.INTEGER,
        defaultValue: 0,
        allowNull: false,
      });
    } catch (e) {
      if (!e.message.includes("Duplicate column name")) throw e;
    }
    try {
      await queryInterface.addColumn("courses", "sales", {
        type: Sequelize.INTEGER,
        defaultValue: 0,
        allowNull: false,
      });
    } catch (e) {
      if (!e.message.includes("Duplicate column name")) throw e;
    }
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn("courses", "views");
    await queryInterface.removeColumn("courses", "sales");
  },
};
