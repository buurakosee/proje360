import { notFound } from 'next/navigation';
import Showcase from '@/components/Showcase';
import { loadShowcase, showcaseMetadata } from '@/lib/showcase';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ host: string }> }) {
  const { host } = await params;
  return showcaseMetadata(loadShowcase({ domain: decodeURIComponent(host) }, false));
}

export default async function Page({ params }: { params: Promise<{ host: string }> }) {
  const { host } = await params;
  const data = loadShowcase({ domain: decodeURIComponent(host) });
  if (!data) notFound();
  return <Showcase data={data} />;
}
