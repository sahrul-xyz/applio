import { Sequelize } from "sequelize";
import databaseConfig from "./database.cjs";

const config = databaseConfig[process.env.NODE_ENV || "development"];

const sequelize = new Sequelize(config.database, config.username, config.password, {
  host: config.host,
  port: config.port,
  dialect: config.dialect,
  timezone: config.timezone,
  logging: false,
  define: config.define,
});

export default sequelize;
