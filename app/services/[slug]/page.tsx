import { notFound } from "next/navigation";
import { Breadcrumb, ContactBand, ProjectCard } from "@/components/editorial";
import { Photo } from "@/components/photo";
import { services } from "@/content/services";
import { projects } from "@/content/projects";
import { metadata as pageMeta } from "@/lib/metadata";

type Params = { params: Promise<{ slug: string }> };
export function generateStaticParams() {
  return services.map(({ slug }) => ({ slug }));
}
export async function generateMetadata({ params }: Params) {
  const { slug } = await params,
    service = services.find((item) => item.slug === slug);
  return service
    ? pageMeta(
        service.name,
        service.intro,
        `/services/${slug}/`,
        service.image[0],
      )
    : {};
}

export default async function Service({ params }: Params) {
  const { slug } = await params;
  const item = services.find((service) => service.slug === slug);
  if (!item) notFound();
  const selected = projects.filter((project) =>
    item.projects.includes(project.slug),
  );
  const variant = services.indexOf(item) % 3;
  return (
    <div className={`service-detail project-variant-${variant}`}>
      <section className="site-width project-hero" data-enter>
        <Breadcrumb collection="Услуги" href="/services/" current={item.name} />
        <div className="section-heading">
          <h1>{item.name}</h1>
          <p>{item.intro}</p>
        </div>
        <div className="project-hero-image">
          <Photo
            slug={item.image[0]}
            index={item.image[1]}
            alt={`VAREN STUDIO — ${item.name.toLowerCase()}`}
            priority
            sizes="100vw"
          />
        </div>
      </section>
      <section className="site-width section-space project-story">
        <h2>Наш подход</h2>
        <p className="intro-copy">{item.approach}</p>
      </section>
      <section className="dark-field section-space">
        <div className="site-width principle-grid">
          <h2>Этапы проектирования</h2>
          <dl>
            {item.steps.map(([title, description]) => (
              <div key={title}>
                <dt>{title}</dt>
                <dd>{description}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      <section className="site-width section-space">
        <div className="section-heading">
          <h2>Связанные проекты</h2>
        </div>
        <div className="related-grid">
          {selected.map((project) => (
            <ProjectCard
              key={project.slug}
              project={project}
              index={projects.indexOf(project)}
            />
          ))}
        </div>
      </section>
      <ContactBand />
    </div>
  );
}
