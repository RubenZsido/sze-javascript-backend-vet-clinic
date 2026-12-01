import {
  PostgreSqlContainer,
  type StartedPostgreSqlContainer,
} from "@testcontainers/postgresql";
import {
  RedisContainer,
  type StartedRedisContainer,
} from "@testcontainers/redis";
import { createClient } from "redis";
import type { DataSource } from "typeorm";

import { createDataSource } from "../../../src/infrastructure/database/data-source";

export interface IntegrationEnvironment {
  readonly postgres: StartedPostgreSqlContainer;
  readonly redis: StartedRedisContainer;
  readonly dataSource: DataSource;
  readonly redisClient: ReturnType<typeof createClient>;
}

export async function startIntegrationEnvironment(): Promise<IntegrationEnvironment> {
  // One disposable pair per integration suite keeps tests realistic and isolated.
  const postgres = await new PostgreSqlContainer("postgres:16").start();
  const redis = await new RedisContainer("redis:8").start();
  const dataSource = createDataSource(postgres.getConnectionUri());
  await dataSource.initialize();
  await dataSource.runMigrations();

  const redisClient = createClient({ url: redis.getConnectionUrl() });
  await redisClient.connect();

  return { postgres, redis, dataSource, redisClient };
}

export async function stopIntegrationEnvironment(
  environment: IntegrationEnvironment | undefined,
): Promise<void> {
  if (!environment) {
    return;
  }

  await environment.redisClient.quit();
  await environment.dataSource.destroy();
  await environment.redis.stop();
  await environment.postgres.stop();
}
