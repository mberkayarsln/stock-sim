import { InstrumentView } from '../instrument/instrument-view';

export interface WatchlistItemView extends InstrumentView {
  lastPrice: string | null;
  lastPriceAt: string | null;
}
