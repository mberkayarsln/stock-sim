export interface AssetRecord {
  exchange: string;
  symbol: string;
  name: string;
}

export interface AssetSource {
  listTradableEquities(): Promise<AssetRecord[]>;
}

export const ASSET_SOURCE = Symbol('ASSET_SOURCE');
