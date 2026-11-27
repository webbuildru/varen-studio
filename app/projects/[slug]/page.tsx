import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import {
  Breadcrumb,
  ContactBand,
  ProjectCard,
  TextLink,
} from "@/components/editorial";
import { Gallery } from "@/components/gallery";
import { Photo } from "@/components/photo";
import { Viewer } from "@/components/architecture/viewer";
import { materials } from "@/content/materials";
import { projects } from "@/content/projects";
import { metadata as pageMeta } from "@/lib/metadata";

type Params = { params: Promise<{ slug: string }> };
export function generateStaticParams() {
  return projects.map(({ slug }) => ({ slug }));
}
export async function generateMetadata({ params }: Params) {
  const { slug } = await params,
    project = projects.find((item) => item.slug === slug);
  return project
    ? pageMeta(project.name, project.summary, `/projects/${slug}/`, slug)
    : {};
}

export default async function ProjectPage({ params }: Params) {
  const { slug } = await params;
  const index = projects.findIndex((item) => item.slug === slug);
  if (index < 0) notFound();
  const project = projects[index],
    next = projects[(index + 1) % projects.length];
  const linked = projects
    .filter((item) => item.slug !== slug && item.category === project.category)
    .slice(0, 2);
  if (linked.length === 0) linked.push(projects[(index + 2) % projects.length]);
  const drawingList = [
    ...project.levels.map((floor, i) => ({
      title: `План · ${floor}`,
      file: `plan-${i}`,
    })),
    { title: "План кровли", file: "roof" },
    { title: "Разрез А–А", file: "section" },
    { title: "Главный фасад", file: "elevation" },
    { title: "Пространственная схема", file: "organization" },
    { title: "Схема отделки", file: "materials" },
  ];
  return (
    <div className={`project-detail project-variant-${index}`}>
      <section className="site-width project-hero" data-enter>
        <Breadcrumb
          collection="Проекты"
          href="/projects/"
          current={project.name}
        />
        <div className="section-heading">
          <h1>{project.name}</h1>
          <p className="eyebrow">
            {project.type}
            <br /> Архитектурное предложение
          </p>
        </div>
        <div className="project-hero-image">
          <Photo
            slug={slug}
            index={index === 3 ? 1 : 0}
            priority
            alt={`${project.name}: ${project.images[index === 3 ? 1 : 0]}`}
            sizes="100vw"
          />
        </div>
      </section>
      <section className="site-width section-space project-story">
        <h2>{project.headline}</h2>
        <div>
          <p className="intro-copy">{project.summary}</p>
          <dl className="specs">
            <div>
              <dt>Окружение</dt>
              <dd>{project.place}</dd>
            </div>
            <div>
              <dt>Уровней в модели</dt>
              <dd>{project.levels.length}</dd>
            </div>
            <div>
              <dt>Ориентировочная площадь</dt>
              <dd>{project.area} м²</dd>
            </div>
          </dl>
        </div>
      </section>
      <section className="site-width section-space space-study">
        <Photo
          slug={slug}
          index={3}
          alt={`${project.name}: ${project.images[3]}`}
          sizes="(max-width: 720px) 100vw, 58vw"
        />
        <div>
          <h2>Помещения и ландшафт</h2>
          <p>{project.spaces}</p>
          <p>{project.landscape}</p>
        </div>
      </section>
      <section className="site-width section-space">
        <div className="section-heading">
          <h2>Визуализации проекта</h2>
          <p className="eyebrow">Фасады, интерьеры и детали</p>
        </div>
        <Gallery
          name={project.name}
          items={project.images.map((title, i) => ({
            title,
            image: slug,
            index: i,
          }))}
        />
      </section>
      <section className="dark-field section-space">
        <div className="site-width">
          <div className="section-heading">
            <h2>Объём и планировка в 3D</h2>
          </div>
          <Viewer project={project} />
        </div>
      </section>
      <section className="site-width section-space">
        <div className="section-heading">
          <h2>Планы и разрезы</h2>
          <p>Схемы передают проектный замысел.</p>
        </div>
        <Gallery
          name={project.name}
          items={drawingList.map(({ title, file }) => ({
            title,
            image: `/drawings/${slug}/${file}.svg`,
            drawing: true,
          }))}
          diagram
        />
      </section>
      <section className="site-width section-space">
        <div className="section-heading">
          <h2>Палитра материалов</h2>
          <TextLink href="/materials/">Библиотека материалов</TextLink>
        </div>
        <div className="swatch-strip">
          {materials
            .filter((m) => project.materials.includes(m.id))
            .map((m) => (
              <a key={m.id} href={`/materials/#${m.id}`}>
                <span
                  style={{
                    backgroundColor: m.color,
                    backgroundImage: `url(/images/materials/${m.id}.webp)`,
                  }}
                />
                {m.name}
              </a>
            ))}
        </div>
      </section>
      <section className="site-width section-space">
        <div className="section-heading">
          <h2>Другие проекты</h2>
          <TextLink href="/projects/">Все проекты</TextLink>
        </div>
        <div className="related-grid">
          {linked.map((item) => (
            <ProjectCard
              key={item.slug}
              project={item}
              index={projects.indexOf(item)}
            />
          ))}
        </div>
      </section>
      <a className="next-project" href={`/projects/${next.slug}/`}>
        <Photo slug={next.slug} alt="" sizes="100vw" />
        <div className="hero-shade" />
        <div className="site-width">
          <p className="eyebrow">Следующий проект</p>
          <h2>{next.name}</h2>
          <ArrowUpRight />
        </div>
      </a>
      <ContactBand />
    </div>
  );
}
