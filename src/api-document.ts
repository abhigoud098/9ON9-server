import type { OpenAPIObject } from '@nestjs/swagger';

export function documentResponses(document: OpenAPIObject) {
  for (const path of Object.values(document.paths)) {
    for (const method of ['get', 'post', 'put', 'patch', 'delete'] as const) {
      const responses = path[method]?.responses;
      if (!responses) continue;
      responses[500] ??= { description: 'Internal server error' };
      for (const [code, response] of Object.entries(responses)) {
        if (
          !response ||
          '$ref' in response ||
          code === '204' ||
          !/^[245]\d\d$/.test(code)
        )
          continue;
        const success = code.startsWith('2');
        response.content ??= {};
        const json = (response.content['application/json'] ??= {});
        json.schema = {
          type: 'object',
          required: [
            'success',
            'statusCode',
            'message',
            'data',
            'errors',
            'meta',
          ],
          properties: {
            success: { type: 'boolean', enum: [success] },
            statusCode: { type: 'integer', enum: [Number(code)] },
            message: { type: 'string' },
            data: json.schema ?? { nullable: true },
            errors: { type: 'array', items: { type: 'string' } },
            meta: { type: 'object', nullable: true },
          },
        };
      }
    }
  }
}
