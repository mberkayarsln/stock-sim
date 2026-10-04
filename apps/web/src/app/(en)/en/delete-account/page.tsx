import { PageFrame } from '../../../../components/PageFrame';
import { DeletePage } from '../../../../components/DeletePage';
import { pageMetadata } from '../../../../metadata';
import { messages } from '../../../../i18n';

export const metadata = pageMetadata('en', 'deleteAccount', messages.en.pages.deleteAccount.title);

export default function Page() {
  return (
    <PageFrame lang="en" page="deleteAccount">
      <DeletePage lang="en" />
    </PageFrame>
  );
}
