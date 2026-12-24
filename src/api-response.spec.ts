import {
  Body,
  Controller,
  Get,
  INestApplication,
  Post,
  Redirect,
  UnprocessableEntityException,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { SwaggerModule } from '@nestjs/swagger';
import { IsString } from 'class-validator';
import request from 'supertest';
import { ApiResponseInterceptor } from './api-response';
import { AllExceptionsFilter } from './all-exceptions.filter';
import { Endpoint, validationPipe } from './customer/http';
import { documentResponses } from './api-document';

class Input {
  @IsString() name: string;
}
@Controller()
class Routes {
  @Post('register')
  register(@Body() input: Input) {
    return input;
  }

  @Get('api/v1/list')
  @Endpoint('List', Input, 200, true)
  list() {
    return [];
  }

  @Get('fail')
  fail() {
    throw new Error('secret');
  }

  @Get('code')
  code() {
    throw new UnprocessableEntityException({
      message: 'Invalid code',
      meta: { email: false },
    });
  }

  @Get('redirect')
  @Redirect()
  redirect() {
    return { url: '/target' };
  }
}

describe('API response format', () => {
  let app: INestApplication;
  beforeAll(async () => {
    const mod = await Test.createTestingModule({
      controllers: [Routes],
    }).compile();
    app = mod.createNestApplication();
    app.useGlobalPipes(validationPipe());
    app.useGlobalInterceptors(new ApiResponseInterceptor());
    app.useGlobalFilters(new AllExceptionsFilter(app.get(HttpAdapterHost)));
    await app.init();
  });
  afterAll(async () => {
    await app.close();
  });
  it('wraps created results', () =>
    request(app.getHttpServer())
      .post('/register')
      .send({ name: 'Sam' })
      .expect(201, {
        success: true,
        statusCode: 201,
        message: 'Created',
        data: { name: 'Sam' },
        errors: [],
        meta: null,
      }));
  it('wraps customer data once', () =>
    request(app.getHttpServer()).get('/api/v1/list').expect(200, {
      success: true,
      statusCode: 200,
      message: 'Success',
      data: [],
      errors: [],
      meta: null,
    }));
  it('keeps validation messages separate', async () => {
    const { body } = await request(app.getHttpServer())
      .post('/register')
      .send({ other: 1 })
      .expect(400);
    expect(body).toEqual({
      success: false,
      statusCode: 400,
      message: 'Validation failed',
      data: null,
      errors: expect.arrayContaining([
        'property other should not exist',
        'name must be a string',
      ]),
      meta: null,
    });
  });
  it.each(['/missing', '/api/v1/missing'])(
    'formats missing route %s',
    async (path) => {
      const { body } = await request(app.getHttpServer()).get(path).expect(404);
      expect(body).toMatchObject({
        success: false,
        statusCode: 404,
        data: null,
        errors: [expect.any(String)],
      });
    },
  );
  it('hides internal details', () =>
    request(app.getHttpServer())
      .get('/fail')
      .expect(500, {
        success: false,
        statusCode: 500,
        message: 'Internal server error',
        data: null,
        errors: ['Internal server error'],
        meta: null,
      }));
  it('preserves verification metadata', async () => {
    const { body } = await request(app.getHttpServer())
      .get('/code')
      .expect(422);
    expect(body.meta).toEqual({ email: false });
  });
  it('preserves redirects', () =>
    request(app.getHttpServer())
      .get('/redirect')
      .expect(302)
      .expect('Location', '/target'));
  it('documents nested data', () => {
    const doc = SwaggerModule.createDocument(app, {
      info: { title: 'Test', version: '1' },
      openapi: '3.0.0',
    });
    documentResponses(doc);
    expect(doc.paths['/api/v1/list'].get?.responses[200]).toMatchObject({
      content: {
        'application/json': {
          schema: {
            properties: { data: { type: 'array' }, success: { enum: [true] } },
          },
        },
      },
    });
  });
});
