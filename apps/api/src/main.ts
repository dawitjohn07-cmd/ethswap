import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import pino from 'pino';
import { AppModule } from './app.module';
import { requestIdMiddleware } from './common/utils/request-id.middleware';

async function bootstrap() {
  const logger = pino({
    level: process.env.LOG_LEVEL || 'info',
  });

  const app = await NestFactory.create(AppModule, {
    bufferLogs: false,
  });

  const configService = app.get(ConfigService);
  const port = configService.get<number>('API_PORT') ?? 4000;
  const webOrigin =
    configService.get<string>('WEB_ORIGIN') ?? 'http://localhost:3000';

  app.use(helmet());
  app.use(cookieParser());
  app.use(requestIdMiddleware);

  app.enableCors({
    origin: webOrigin,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'x-csrf-token', 'x-request-id'],
  });

  app.setGlobalPrefix('api/v1');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('EthSwap API')
    .setDescription(
      'Production-oriented consumer-to-consumer item exchange REST API (/api/v1)',
    )
    .setVersion('1.0.0')
    .addCookieAuth('ethswap_access')
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  await app.listen(port);
  logger.info(
    { port, webOrigin },
    `EthSwap API listening on http://localhost:${port}/api/v1 (Swagger: /api/docs)`,
  );
}

bootstrap();
