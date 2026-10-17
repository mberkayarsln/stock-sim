import { ForbiddenException } from '@nestjs/common';
import { ProFeature } from './pro-limits';

export class ProRequiredException extends ForbiddenException {
  constructor(feature: ProFeature) {
    super({ statusCode: 403, code: 'PRO_REQUIRED', feature, message: 'Pro required' });
  }
}
