import "dotenv/config";
import { defineConfig } from "drizzle-kit";
import { databaseCredentials } from "./src/db/connection";

export default defineConfig({
  dialect: "mysql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: databaseCredentials(),
});
