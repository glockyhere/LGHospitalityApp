import { Pool } from "pg";
import { logger } from "./logger";
import { randomUUID } from "node:crypto";

async function main() {
  const pg = new Pool({ connectionString: process.env.PG_DSN });

  await pg.query(`
    INSERT INTO property_groups (id, tenant, name, region) VALUES
      ($1, 'demo', 'European properties', 'eu-west-3'),
      ($2, 'demo', 'North America properties', 'us-east-1')
    ON CONFLICT DO NOTHING
  `, [randomUUID(), randomUUID()]);

  await pg.query(`
    INSERT INTO ota_policy (tenant) VALUES ('demo')
    ON CONFLICT DO NOTHING
  `);

  logger.info("seed complete");
  await pg.end();
}

main().catch((err) => {
  logger.fatal({ err }, "seed failed");
  process.exit(1);
});
