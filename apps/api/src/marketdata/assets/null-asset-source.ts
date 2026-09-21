import { Injectable } from '@nestjs/common';
import { AssetRecord, AssetSource } from './asset-source.interface';

@Injectable()
export class NullAssetSource implements AssetSource {
  async listTradableEquities(): Promise<AssetRecord[]> {
    return [];
  }
}
