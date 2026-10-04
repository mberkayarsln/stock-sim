import { PageFrame } from '../../../../components/PageFrame';
import { DocPage } from '../../../../components/DocPage';
import { pageMetadata } from '../../../../metadata';
import { messages } from '../../../../i18n';

export const metadata = pageMetadata('en', 'terms', messages.en.pages.terms.title);

export default function Page() {
  return (
    <PageFrame lang="en" page="terms">
      <DocPage lang="en" kind="terms" />
    </PageFrame>
  );
}
