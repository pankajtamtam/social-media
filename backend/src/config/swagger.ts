import swaggerJSDoc from 'swagger-jsdoc';
import path from 'path';
import { env } from './env';

export const swaggerSpec = swaggerJSDoc({
  definition: {
    openapi: '3.1.0',
    info: {
      title: 'ORM Platform API',
      version: '1.0.0',
      description:
        'Enterprise Online Reputation Management Platform — REST API. ' +
        'All responses are JSON. Authenticate via `Authorization: Bearer <jwt>`.',
    },
    servers: [
      { url: '/api', description: 'Same-origin (nginx)' },
      { url: `http://localhost:${env.port}/api`, description: 'Local backend' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
      schemas: {
        Error: {
          type: 'object',
          required: ['error'],
          properties: {
            error: {
              type: 'object',
              required: ['code', 'message'],
              properties: {
                code:      { type: 'string' },
                message:   { type: 'string' },
                details:   { type: 'array', items: { type: 'object' } },
                requestId: { type: 'string' },
              },
            },
          },
        },
        Pagination: {
          type: 'object',
          properties: {
            page: { type: 'integer' }, pageSize: { type: 'integer' },
            total: { type: 'integer' }, totalPages: { type: 'integer' },
          },
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: [path.join(__dirname, '../routes/**/*.ts'), path.join(__dirname, '../controllers/**/*.ts')],
});
