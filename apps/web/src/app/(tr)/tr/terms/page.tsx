import { PageFrame } from '../../../../components/PageFrame';
import { DocPage } from '../../../../components/DocPage';
import { pageMetadata } from '../../../../metadata';
import { messages } from '../../../../i18n';

export const metadata = pageMetadata('tr', 'terms', messages.tr.pages.terms.title);

export default function Page() {
  return (
    <PageFrame lang="tr" page="terms">
      <DocPage lang="tr" kind="terms" />
    </PageFrame>
  );
}
