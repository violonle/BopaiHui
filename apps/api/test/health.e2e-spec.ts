import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { describe, it } from 'vitest';
import { AppModule } from '../src/app.module.js';

describe('GET /health', () => {
  it('reports that the public API is healthy', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    const app: INestApplication = moduleRef.createNestApplication();
    await app.init();

    await request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect(({ body }) => {
        if (body.service !== 'bopaihui-api' || body.status !== 'ok' || body.dependencies?.database !== 'ok') throw new Error('unexpected health response');
      });

    await app.close();
  });
});
