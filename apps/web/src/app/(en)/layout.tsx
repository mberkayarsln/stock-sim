import type { ReactNode } from 'react';
import '../../styles/global.css';
import { RootDocument, rootMetadata, rootViewport } from '../../components/RootDocument';

export const metadata = rootMetadata;
export const viewport = rootViewport;

export default function Layout({ children }: { children: ReactNode }) {
  return <RootDocument lang="en">{children}</RootDocument>;
}
