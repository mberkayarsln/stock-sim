import { PageFrame } from '../../../components/PageFrame';
import { HomePage } from '../../../components/HomePage';
import { pageMetadata } from '../../../metadata';

export const metadata = pageMetadata('en', 'home');

export default function Page() {
  return (
    <PageFrame lang="en" page="home">
      <HomePage lang="en" />
    </PageFrame>
  );
}
