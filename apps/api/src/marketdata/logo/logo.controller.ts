import { BadRequestException, Controller, Get, NotFoundException, Param, Res } from '@nestjs/common';
import type { Response } from 'express';
import { LogoService } from './logo.service';

const SYMBOL_PATTERN = /^[A-Za-z0-9.\-]{1,12}$/;

@Controller('market/logos')
export class LogoController {
  constructor(private readonly logos: LogoService) {}

  @Get(':symbol')
  async getLogo(@Param('symbol') symbol: string, @Res() res: Response): Promise<void> {
    if (!SYMBOL_PATTERN.test(symbol)) {
      throw new BadRequestException('Invalid symbol');
    }
    const logo = await this.logos.getLogo(symbol);
    if (!logo) {
      throw new NotFoundException('No logo');
    }
    res.setHeader('Content-Type', logo.contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(logo.data);
  }
}
