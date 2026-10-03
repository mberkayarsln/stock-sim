const NARROW = new Set(['i', 'l', 'j', 'ı', 'I', "'", '|', '!']);
const PUNCT = new Set(['.', ',', ':', ';', '·']);
const SEMI = new Set(['f', 't', 'r', '(', ')', '/', ' ']);
const WIDE = new Set(['m', 'w', 'M', 'W', '%']);

function charWidth(ch: string): number {
  if (ch === ' ') return 0.27;
  if (NARROW.has(ch)) return 0.25;
  if (PUNCT.has(ch)) return 0.27;
  if (SEMI.has(ch)) return 0.36;
  if (WIDE.has(ch)) return 0.86;
  if (/[0-9$÷=≈+−×-]/.test(ch)) return 0.62;
  if (/[A-ZÇĞİÖŞÜ]/.test(ch)) return 0.68;
  return 0.54;
}

function attr(attrs: string, name: string): string | undefined {
  return attrs.match(new RegExp(`${name}="([^"]*)"`))?.[1];
}

function runWidth(text: string, size: number, weight: number): number {
  const factor = weight >= 600 ? 1.05 : weight >= 500 ? 1.02 : 1;
  return [...text].reduce((sum, ch) => sum + charWidth(ch), 0) * size * factor * 0.94;
}

export function anchorMixedText(xml: string): string {
  return xml.replace(
    /<text([^>]*)>([^<]*)<tspan([^>]*)>([^<]*)<\/tspan>([^<]*)<\/text>/g,
    (match, textAttrs: string, before: string, spanAttrs: string, inner: string, after: string) => {
      const anchor = attr(textAttrs, 'text-anchor');
      const x = Number(attr(textAttrs, 'x'));
      if ((anchor !== 'middle' && anchor !== 'end') || Number.isNaN(x)) return match;
      const size = Number(attr(textAttrs, 'font-size') ?? 13);
      const weight = Number(attr(textAttrs, 'font-weight') ?? 400);
      const spanSize = Number(attr(spanAttrs, 'font-size') ?? size);
      const spanWeight = Number(attr(spanAttrs, 'font-weight') ?? weight);
      const width = runWidth(before + after, size, weight) + runWidth(inner, spanSize, spanWeight);
      const start = anchor === 'middle' ? x - width / 2 : x - width;
      const fixed = textAttrs.replace(/ x="[^"]*"/, ` x="${start.toFixed(1)}"`).replace(/text-anchor="[^"]*"/, 'text-anchor="start"');
      return `<text${fixed}>${before}<tspan${spanAttrs}>${inner}</tspan>${after}</text>`;
    },
  );
}
