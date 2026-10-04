import { PageFrame } from '../../../../components/PageFrame';
import { SupportPage } from '../../../../components/SupportPage';
import { pageMetadata } from '../../../../metadata';
import { messages } from '../../../../i18n';

export const metadata = pageMetadata('en', 'support', messages.en.pages.support.title);

export default function Page() {
  return (
    <PageFrame lang="en" page="support">
      <SupportPage lang="en" />
    </PageFrame>
  );
}
