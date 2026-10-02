import { useMemo } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useTheme } from '@/theme/theme-provider';
import { ColorTokens } from '@/theme/tokens';
import { DIAGRAM_SVGS, ILLUSTRATION_SVGS } from './svgs';
import { DIAGRAM_SVGS_2, ILLUSTRATION_SVGS_2 } from './svgs-2';
import { DIAGRAM_SVGS_3 } from './svgs-3';
import { DIAGRAM_SVGS_4 } from './svgs-4';
import { ILLUSTRATION_SVGS_EXTRA } from './svgs-extra';
import { diagramToEnglish } from './diagram-en';
import { useLanguage } from '@/i18n';

const DIAGRAMS: Record<string, string> = { ...DIAGRAM_SVGS, ...DIAGRAM_SVGS_2, ...DIAGRAM_SVGS_3, ...DIAGRAM_SVGS_4 };
const ILLUSTRATIONS: Record<string, string> = { ...ILLUSTRATION_SVGS, ...ILLUSTRATION_SVGS_2, ...ILLUSTRATION_SVGS_EXTRA };

function aspectOf(xml: string): number {
  const m = xml.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  return m ? Number(m[1]) / Number(m[2]) : 1;
}

function ThemedSvg({ xml, fill, style }: { xml: string; fill?: boolean; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  const themed = useMemo(
    () => xml.replace(/var\(--([a-zA-Z]+)\)/g, (_, token: string) => colors[token as keyof ColorTokens] ?? colors.text),
    [xml, colors],
  );

  return (
    <View style={[fill ? { flex: 1, alignSelf: 'stretch' } : { width: '100%', aspectRatio: aspectOf(xml) }, style]}>
      <SvgXml xml={themed} width="100%" height="100%" />
    </View>
  );
}

const ENGLISH_CACHE = new Map<string, string>();

function englishDiagram(type: string, xml: string): string {
  const cached = ENGLISH_CACHE.get(type);
  if (cached) return cached;
  const translated = diagramToEnglish(type, xml);
  ENGLISH_CACHE.set(type, translated);
  return translated;
}

export function Diagram({ type, style }: { type: string; style?: StyleProp<ViewStyle> }) {
  const language = useLanguage((s) => s.language);
  const xml = DIAGRAMS[type];
  if (!xml) return null;
  return <ThemedSvg xml={language === 'en' ? englishDiagram(type, xml) : xml} style={style} />;
}

export function Illustration({ name, fill, style }: { name: string; fill?: boolean; style?: StyleProp<ViewStyle> }) {
  const xml = ILLUSTRATIONS[name];
  return xml ? <ThemedSvg xml={xml} fill={fill} style={style} /> : null;
}
