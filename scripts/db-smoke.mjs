/**
 * Quick Postgres connectivity check (no Prisma schema required).
 * Usage: DATABASE_URL='postgresql://...' npm run db:smoke
 */
import pg from "pg";

const { Client } = pg;

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error(
      "Missing DATABASE_URL. Example:\n" +
        "  DATABASE_URL='postgresql://ummah:ummah_dev@localhost:5432/ummah_jobs' npm run db:smoke",
    );
    process.exit(1);
  }

  const client = new Client({ connectionString: url });
  await client.connect();
  const { rows } = await client.query(
    "SELECT current_database() AS db, 1 AS ok",
  );
  console.log("Postgres OK:", rows[0]);
  await client.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
