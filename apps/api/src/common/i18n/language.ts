import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export type Language = 'tr' | 'en';

export function parseLanguage(header: string | string[] | undefined): Language {
  const value = Array.isArray(header) ? header[0] : header;
  return value?.trim().toLowerCase().startsWith('tr') ? 'tr' : 'en';
}

export const Lang = createParamDecorator((_data: unknown, ctx: ExecutionContext): Language => {
  const request = ctx.switchToHttp().getRequest();
  return parseLanguage(request.headers['accept-language']);
});
