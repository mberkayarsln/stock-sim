import { Currency } from '../../common/money/currency.enum';
import { AssetSource } from '../../marketdata/assets/asset-source.interface';
import { InstrumentType } from '../domain/instrument-type.enum';
import { InstrumentSpec } from '../instrument.mapper';
import { InstrumentCatalogWriter } from './instrument-catalog-writer';
import { InstrumentCatalogSyncService } from './instrument-catalog-sync.service';

describe('InstrumentCatalogSyncService', () => {
  function build(assets: any[]) {
    const source = {
      listTradableEquities: jest.fn().mockResolvedValue(assets),
    } as unknown as AssetSource;
    const written: InstrumentSpec[] = [];
    const writer = {
      write: jest.fn(async (specs: InstrumentSpec[]) => {
        written.push(...specs);
        return specs.length;
      }),
    } as unknown as InstrumentCatalogWriter;
    const service = new InstrumentCatalogSyncService(source, writer);
    return { service, writer, written };
  }

  it('maps assets to STOCK/USD specs with MIC exchange', async () => {
    const { service, written } = build([
      { exchange: 'NASDAQ', symbol: 'AAPL', name: 'Apple Inc.' },
    ]);

    const count = await service.sync();

    expect(count).toBe(1);
    expect(written[0]).toMatchObject({
      type: InstrumentType.STOCK,
      currency: Currency.USD,
      name: 'Apple Inc.',
    });
    expect(written[0].symbolId.key).toBe('XNAS:AAPL');
  });

  it('falls back to raw exchange and warns on unknown', async () => {
    const { service, written } = build([
      { exchange: 'WEIRD', symbol: 'ZZZZ', name: 'Weird Co' },
    ]);
    const warn = jest
      .spyOn((service as any).logger, 'warn')
      .mockImplementation(() => undefined);

    await service.sync();

    expect(warn).toHaveBeenCalledTimes(1);
    expect(written[0].symbolId.key).toBe('WEIRD:ZZZZ');
  });

  it('writes every fetched asset', async () => {
    const { service, writer } = build([
      { exchange: 'NASDAQ', symbol: 'AAPL', name: 'Apple' },
      { exchange: 'NYSE', symbol: 'KO', name: 'Coca-Cola' },
    ]);

    await service.sync();

    expect(writer.write).toHaveBeenCalledTimes(1);
    expect((writer.write as jest.Mock).mock.calls[0][0]).toHaveLength(2);
  });
});
