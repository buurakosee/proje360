import Showcase from '@/components/Showcase';
import { requireProject } from '@/lib/auth';
import { loadShowcase } from '@/lib/showcase';

export default async function Preview({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { project } = await requireProject(Number(id));
  const data = loadShowcase({ draftId: project.id }, false)!;
  return (
    <div>
      <div className="notice" style={{ borderRadius: 0, textAlign: 'center' }}>Önizleme — bu görünüm yalnızca size açıktır{project.published ? '' : '; proje henüz yayında değil'}.</div>
      <Showcase data={data} preview />
    </div>
  );
}
