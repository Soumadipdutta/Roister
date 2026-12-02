import { neon } from "@neondatabase/serverless";

async function testConnection() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error("DATABASE_URL is missing");
  }

  const sql = neon(databaseUrl);

  const result = await sql`SELECT NOW() AS current_time, version() AS version`;

  console.log("Neon database connected successfully!");
  console.log(result);
}

testConnection().catch((error) => {
  console.error("Database connection failed:", error);
  process.exit(1);
});