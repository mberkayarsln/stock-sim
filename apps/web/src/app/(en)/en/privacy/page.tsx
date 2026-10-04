import { PageFrame } from '../../../../components/PageFrame';
import { DocPage } from '../../../../components/DocPage';
import { pageMetadata } from '../../../../metadata';
import { messages } from '../../../../i18n';

export const metadata = pageMetadata('en', 'privacy', messages.en.pages.privacy.title);

export default function Page() {
  return (
    <PageFrame lang="en" page="privacy">
      <DocPage lang="en" kind="privacy" />
    </PageFrame>
  );
}
