import { Sequelize } from "sequelize";

const globalForDb = globalThis;

export function getSequelize() {
  if (!globalForDb.__devspaceSequelize) {
    if(process.env.NODE_ENV==='production'&&!process.env.DATABASE_URL)throw Error('DATABASE_URL is required in production');
    const databaseUrl =
      process.env.DATABASE_URL || "postgres://postgres:postgres@localhost:5432/devspace";

    globalForDb.__devspaceSequelize = new Sequelize(databaseUrl, {
      dialect: "postgres",
      logging: false,
      pool: {
        max: 20,
        min: 2,
        acquire: 30000,
        idle: 10000,
      },
    });
  }
  return globalForDb.__devspaceSequelize;
}
