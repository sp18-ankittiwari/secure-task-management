'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    /**
     * Add seed commands here.
     *
     * Example:
     * await queryInterface.bulkInsert('People', [{
     *   name: 'John Doe',
     *   isBetaMember: false
     * }], {});
    */
    await queryInterface.bulkInsert('Permissions', [
      { action: 'user.create', createdAt: new Date(), updatedAt: new Date() },
      { action: 'user.update', createdAt: new Date(), updatedAt: new Date() },
      { action: 'task.create', createdAt: new Date(), updatedAt: new Date() },
      { action: 'task.update', createdAt: new Date(), updatedAt: new Date() },
      { action: 'task.view',   createdAt: new Date(), updatedAt: new Date() }
    ]);
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add commands to revert seed here.
     *
     * Example:
     * await queryInterface.bulkDelete('People', null, {});
     */
    await queryInterface.bulkDelete('Permissions', null, {});
  }
};
