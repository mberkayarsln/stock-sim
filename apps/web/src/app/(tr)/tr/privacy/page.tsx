import { PageFrame } from '../../../../components/PageFrame';
import { DocPage } from '../../../../components/DocPage';
import { pageMetadata } from '../../../../metadata';
import { messages } from '../../../../i18n';

export const metadata = pageMetadata('tr', 'privacy', messages.tr.pages.privacy.title);

export default function Page() {
  return (
    <PageFrame lang="tr" page="privacy">
      <DocPage lang="tr" kind="privacy" />
    </PageFrame>
  );
}
