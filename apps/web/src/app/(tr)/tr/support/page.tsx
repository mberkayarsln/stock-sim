import { PageFrame } from '../../../../components/PageFrame';
import { SupportPage } from '../../../../components/SupportPage';
import { pageMetadata } from '../../../../metadata';
import { messages } from '../../../../i18n';

export const metadata = pageMetadata('tr', 'support', messages.tr.pages.support.title);

export default function Page() {
  return (
    <PageFrame lang="tr" page="support">
      <SupportPage lang="tr" />
    </PageFrame>
  );
}
