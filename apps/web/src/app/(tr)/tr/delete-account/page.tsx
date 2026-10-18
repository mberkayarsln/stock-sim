import { PageFrame } from '../../../../components/PageFrame';
import { DeletePage } from '../../../../components/DeletePage';
import { pageMetadata } from '../../../../metadata';
import { messages } from '../../../../i18n';

export const metadata = pageMetadata('tr', 'deleteAccount', messages.tr.pages.deleteAccount.title);

export default function Page() {
  return (
    <PageFrame lang="tr" page="deleteAccount">
      <DeletePage lang="tr" />
    </PageFrame>
  );
}
