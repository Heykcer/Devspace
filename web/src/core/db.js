import { Sequelize } from "sequelize";
import pg from "pg";
import {databasePool} from "./runtime-rules.mjs";

const globalForDb = globalThis;

export function getSequelize() {
  if (!globalForDb.__devspaceSequelize) {
    if(process.env.NODE_ENV==='production'&&!process.env.DATABASE_URL)throw Error('DATABASE_URL is required in production');
    const databaseUrl =
      process.env.DATABASE_URL || "postgres://postgres:postgres@localhost:5432/devspace";

    globalForDb.__devspaceSequelize = new Sequelize(databaseUrl, {
      dialect: "postgres",
      dialectModule: pg,
      logging: false,
      pool: databasePool(process.env),
    });
  }
  return globalForDb.__devspaceSequelize;
}
