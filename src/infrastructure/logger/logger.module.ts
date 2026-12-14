import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LoggerModule as PinoLoggerModule } from 'nestjs-pino';
import { requestContext } from '@common/context/request-context.storage';

@Module({
  imports: [
    PinoLoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const isProd = config.get<string>('app.nodeEnv') === 'production';

        return {
          pinoHttp: {
            level: isProd ? 'info' : 'debug',
            redact: {
              paths: [
                'req.headers.authorization',
                'req.headers.cookie',
                '*.password',
                '*.token',
                '*.refreshToken',
              ],
              censor: '[REDACTED]',
            },
            customProps: (req) => {
              const reqWithTrace = req as {
                traceId?: string;
                requestId?: string;
              };
              return {
                traceId: reqWithTrace.traceId ?? requestContext.getTraceId(),
                requestId:
                  reqWithTrace.requestId ?? requestContext.getRequestId(),
              };
            },
            transport: isProd
              ? undefined
              : {
                  target: 'pino-pretty',
                  options: {
                    singleLine: true,
                    colorize: true,
                  },
                },
          },
        };
      },
    }),
  ],
  exports: [PinoLoggerModule],
})
export class LoggerModule {}
