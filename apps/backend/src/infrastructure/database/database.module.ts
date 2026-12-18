import { Module } from '@nestjs/common';
import { TypeOrmModule, type TypeOrmModuleOptions } from '@nestjs/typeorm';
import { loadEnv } from './env.js';

export function buildTypeOrmConfig(): TypeOrmModuleOptions {
  loadEnv();

  const useSsl = (process.env.DB_SSL ?? 'true') !== 'false';
  const synchronize = process.env.DB_SYNCHRONIZE === 'true';
  const databaseUrl = process.env.DATABASE_URL?.trim();

  const connectionTimeoutMillis = Number(
    process.env.DB_CONNECTION_TIMEOUT_MS ?? 10_000,
  );
  const queryTimeout = Number(process.env.DB_QUERY_TIMEOUT_MS ?? 15_000);

  const baseOptions: TypeOrmModuleOptions = {
    type: 'postgres',
    autoLoadEntities: true,
    synchronize,
    ssl: useSsl ? { rejectUnauthorized: false } : false,
    extra: {
      connectionTimeoutMillis:
        Number.isFinite(connectionTimeoutMillis) && connectionTimeoutMillis > 0
          ? connectionTimeoutMillis
          : 10_000,
      query_timeout:
        Number.isFinite(queryTimeout) && queryTimeout > 0
          ? queryTimeout
          : 15_000,
    },
  };

  if (databaseUrl) {
    return {
      ...baseOptions,
      url: databaseUrl,
    };
  }

  return {
    ...baseOptions,
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5432),
    username: process.env.DB_USERNAME ?? 'postgres',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME ?? 'postgres',
  };
}

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: buildTypeOrmConfig,
    }),
  ],
})
export class DatabaseModule {}
