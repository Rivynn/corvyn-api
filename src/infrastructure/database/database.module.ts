import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const allowPublicKeyRetrieval =
          (
            process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL ?? 'true'
          ).toLowerCase() === 'true';

        return {
          type: 'mysql',
          host: config.get<string>('database.host') ?? '127.0.0.1',
          port: config.get<number>('database.port') ?? 3306,
          username: config.get<string>('database.username') ?? 'root',
          password: config.get<string>('database.password') ?? '',
          database: config.get<string>('database.database') ?? 'corvyn_db',
          autoLoadEntities: true,
          synchronize: false,
          migrations: ['dist/infrastructure/database/migrations/*.js'],
          extra: {
            allowPublicKeyRetrieval,
          },
        };
      },
    }),
  ],
  exports: [TypeOrmModule],
})
export class DatabaseModule {}
