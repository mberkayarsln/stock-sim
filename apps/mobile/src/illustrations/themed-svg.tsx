import { useMemo } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useTheme } from '@/theme/theme-provider';
import { ColorTokens } from '@/theme/tokens';
import { DIAGRAM_SVGS, ILLUSTRATION_SVGS } from './svgs';
import { DIAGRAM_SVGS_2, ILLUSTRATION_SVGS_2 } from './svgs-2';
import { DIAGRAM_SVGS_3 } from './svgs-3';
import { DIAGRAM_SVGS_4 } from './svgs-4';
import { DIAGRAM_SVGS_5 } from './svgs-5';
import { DIAGRAM_SVGS_6 } from './svgs-6';
import { DIAGRAM_SVGS_7 } from './svgs-7';
import { DIAGRAM_SVGS_8 } from './svgs-8';
import { DIAGRAM_SVGS_9 } from './svgs-9';
import { DIAGRAM_SVGS_10 } from './svgs-10';
import { DIAGRAM_SVGS_11 } from './svgs-11';
import { DIAGRAM_SVGS_12 } from './svgs-12';
import { ILLUSTRATION_SVGS_EXTRA } from './svgs-extra';
import { ILLUSTRATION_SVGS_UI } from './svgs-ui';
import { ILLUSTRATION_SVGS_UI_2 } from './svgs-ui-2';
import { ILLUSTRATION_SVGS_UI_3 } from './svgs-ui-3';
import { ILLUSTRATION_SVGS_UI_4 } from './svgs-ui-4';
import { ILLUSTRATION_SVGS_UI_5 } from './svgs-ui-5';
import { ILLUSTRATION_SVGS_UI_6 } from './svgs-ui-6';
import { ILLUSTRATION_SVGS_UI_7 } from './svgs-ui-7';
import { ILLUSTRATION_SVGS_UI_8 } from './svgs-ui-8';
import { ILLUSTRATION_SVGS_UI_9 } from './svgs-ui-9';
import { ILLUSTRATION_SVGS_UI_10 } from './svgs-ui-10';
import { ILLUSTRATION_SVGS_UI_11 } from './svgs-ui-11';
import { ILLUSTRATION_SVGS_UI_12 } from './svgs-ui-12';
import { diagramToEnglish } from './diagram-en';
import { anchorMixedText } from './text-anchor';
import { useLanguage } from '@/i18n';

const DIAGRAMS: Record<string, string> = { ...DIAGRAM_SVGS, ...DIAGRAM_SVGS_2, ...DIAGRAM_SVGS_3, ...DIAGRAM_SVGS_4, ...DIAGRAM_SVGS_5, ...DIAGRAM_SVGS_6, ...DIAGRAM_SVGS_7, ...DIAGRAM_SVGS_8, ...DIAGRAM_SVGS_9, ...DIAGRAM_SVGS_10, ...DIAGRAM_SVGS_11, ...DIAGRAM_SVGS_12 };
const ILLUSTRATIONS: Record<string, string> = { ...ILLUSTRATION_SVGS, ...ILLUSTRATION_SVGS_2, ...ILLUSTRATION_SVGS_EXTRA, ...ILLUSTRATION_SVGS_UI, ...ILLUSTRATION_SVGS_UI_2, ...ILLUSTRATION_SVGS_UI_3, ...ILLUSTRATION_SVGS_UI_4, ...ILLUSTRATION_SVGS_UI_5, ...ILLUSTRATION_SVGS_UI_6, ...ILLUSTRATION_SVGS_UI_7, ...ILLUSTRATION_SVGS_UI_8, ...ILLUSTRATION_SVGS_UI_9, ...ILLUSTRATION_SVGS_UI_10, ...ILLUSTRATION_SVGS_UI_11, ...ILLUSTRATION_SVGS_UI_12 };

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

const DIAGRAM_CACHE = new Map<string, string>();

function prepareDiagram(type: string, xml: string, language: string): string {
  const key = `${language}:${type}`;
  const cached = DIAGRAM_CACHE.get(key);
  if (cached) return cached;
  const prepared = anchorMixedText(language === 'en' ? diagramToEnglish(type, xml) : xml);
  DIAGRAM_CACHE.set(key, prepared);
  return prepared;
}

export function Diagram({ type, style }: { type: string; style?: StyleProp<ViewStyle> }) {
  const language = useLanguage((s) => s.language);
  const xml = DIAGRAMS[type];
  if (!xml) return null;
  return <ThemedSvg xml={prepareDiagram(type, xml, language)} style={style} />;
}

export function Illustration({ name, fill, style }: { name: string; fill?: boolean; style?: StyleProp<ViewStyle> }) {
  const xml = ILLUSTRATIONS[name];
  return xml ? <ThemedSvg xml={xml} fill={fill} style={style} /> : null;
}
