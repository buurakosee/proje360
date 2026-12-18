import { NavLink } from '@/components/NavLink';
import { requireProject } from '@/lib/auth';

export default async function ProjectLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { project } = await requireProject(Number(id));
  const base = `/panel/proje/${project.id}`;
  const tabs: [string, string][] = [
    ['', 'Genel'],
    ['/gorseller', 'Görseller'],
    ['/bloklar', project.type === 'villa' ? 'Yerleşim' : 'Bloklar'],
    ['/daireler', project.type === 'villa' ? 'Villalar' : 'Daireler'],
    ['/tur', '360° Tur'],
    ['/konum', 'Konum'],
    ['/videolar', 'Videolar'],
    ['/yayin', 'Yayın ve alan adı'],
  ];
  return (
    <>
      <header>
        <div>
          <div className="muted small">Proje</div>
          <h1 className="serif">{project.name}</h1>
        </div>
        <div className="row">
          <span className="badge" style={project.published ? { background: '#e4f3eb', color: '#22603f' } : {}}>
            {project.published ? 'Yayında' : 'Taslak'}
          </span>
          <a className="btn" href={`/onizleme/${project.id}`} target="_blank">
            Önizle
          </a>
          {project.published ? (
            <a className="btn primary" href={`/p/${project.slug}`} target="_blank">
              Canlı sayfa
            </a>
          ) : null}
        </div>
      </header>
      <nav className="tabs">
        {tabs.map(([href, label]) => (
          <NavLink key={href} href={base + href} exact className="">
            {label}
          </NavLink>
        ))}
      </nav>
      {children}
    </>
  );
}
