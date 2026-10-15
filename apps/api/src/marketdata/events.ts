import { Quote } from './domain/quote';
import { OptionQuote } from './options/option-types';

export const PRICE_TICK = 'price.tick';

export type PriceTickEvent = Quote;

export const OPTION_QUOTE = 'option.quote';

export type OptionQuoteEvent = OptionQuote;
