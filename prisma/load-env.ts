import { config } from "dotenv";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** Load `.env` from the project root (not `process.cwd()`), so `db seed` works from any cwd. */
config({ path: join(dirname(fileURLToPath(import.meta.url)), "..", ".env") });
