import { PageFrame } from '../../../components/PageFrame';
import { HomePage } from '../../../components/HomePage';
import { pageMetadata } from '../../../metadata';

export const metadata = pageMetadata('tr', 'home');

export default function Page() {
  return (
    <PageFrame lang="tr" page="home">
      <HomePage lang="tr" />
    </PageFrame>
  );
}
