import { notFound } from 'next/navigation';
import Showcase from '@/components/Showcase';
import { loadShowcase, showcaseMetadata } from '@/lib/showcase';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return showcaseMetadata(loadShowcase({ slug }, false));
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = loadShowcase({ slug });
  if (!data) notFound();
  return <Showcase data={data} />;
}
