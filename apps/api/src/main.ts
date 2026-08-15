import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module.js';

const port = Number(process.env.API_PORT ?? 3001);
const app = await NestFactory.create(AppModule);
app.use(cookieParser());
app.useGlobalPipes(
  new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }),
);
app.enableCors({
  credentials: true,
  origin: (process.env.WEB_ORIGIN ?? 'http://localhost:3000').split(',').map((value) => value.trim()),
});
await app.listen(port);
