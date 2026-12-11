const { DataTypes } = require('sequelize');

module.exports = {
  async up({ context }) {
    const query = context.getQueryInterface();
    const columns = await query.describeTable('user_details');
    if (!columns.regional_office) {
      await query.addColumn('user_details', 'regional_office', {
        type: DataTypes.STRING(191),
        allowNull: true,
      });
    }
  },
  async down({ context }) {
    await context
      .getQueryInterface()
      .removeColumn('user_details', 'regional_office');
  },
};
