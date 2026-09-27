import { InstrumentType } from '../domain/instrument-type.enum';

export interface AssetRecord {
  exchange: string;
  symbol: string;
  name: string;
  type: InstrumentType;
}

export interface AssetSource {
  listActiveUsEquities(): Promise<AssetRecord[]>;
}

export const ASSET_SOURCE = Symbol('ASSET_SOURCE');
