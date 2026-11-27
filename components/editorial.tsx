import { ArrowDown, ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { Monogram } from "@/components/navigation";
import { navigation } from "@/content/navigation";
import { Photo } from "@/components/photo";
import type { Project } from "@/content/projects";

export function TextLink({
  href,
  children,
  down = false,
}: {
  href: string;
  children: ReactNode;
  down?: boolean;
}) {
  return (
    <a className="text-link" href={href}>
      {children}
      {down ? <ArrowDown size={17} /> : <ArrowUpRight size={17} />}
    </a>
  );
}

export function PageIntro({
  title,
  children,
  kicker,
}: {
  title: string;
  children?: ReactNode;
  kicker?: string;
}) {
  return (
    <section className="site-width page-intro" data-enter>
      {kicker && <p className="eyebrow">{kicker}</p>}
      <h1>{title}</h1>
      {children && <div className="intro-copy">{children}</div>}
    </section>
  );
}

export function ProjectCard({
  project,
  index = 0,
  heading = "h3",
}: {
  project: Project;
  index?: number;
  heading?: "h2" | "h3";
}) {
  const Heading = heading;
  return (
    <article className="project-card">
      <a href={`/projects/${project.slug}/`} className="project-link">
        <div className="project-image">
          <Photo
            slug={project.slug}
            alt={`${project.name}: ${project.images[0]}`}
            sizes="(max-width: 700px) 100vw, (max-width: 1200px) 55vw, 48vw"
          />
        </div>
        <div className="project-card-info">
          <div>
            <p className="eyebrow">
              {project.category} <span aria-hidden="true">/</span>{" "}
              {String(index + 1).padStart(2, "0")}
            </p>
            <Heading>{project.name}</Heading>
          </div>
          <ArrowUpRight size={25} />
        </div>
      </a>
      <TextLink href={`/architecture-explorer/?project=${project.slug}`}>
        Посмотреть в 3D
      </TextLink>
    </article>
  );
}

export function ContactBand() {
  return (
    <section className="contact-band">
      <div className="site-width">
        <h2>Обсудим ваш проект</h2>
        <TextLink href="/contact/">Связаться со студией</TextLink>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-width footer-top">
        <div>
          <a
            href="/"
            className="wordmark"
            aria-label="VAREN STUDIO — на главную"
          >
            <Monogram size={34} /> VAREN STUDIO
          </a>
          <p>Архитектура и дизайн интерьеров</p>
        </div>
        <nav aria-label="Навигация в подвале">
          {navigation.map(([name, href]) => (
            <a key={href} href={href}>
              {name}
            </a>
          ))}
        </nav>
      </div>
      <div className="site-width footer-bottom">
        <small>© 2026 VAREN STUDIO</small>
        <div>
          <a href="/privacy/">Конфиденциальность</a>
          <a href="/terms/">Условия использования</a>
        </div>
      </div>
    </footer>
  );
}

export function Breadcrumb({
  collection,
  href,
  current,
}: {
  collection: string;
  href: string;
  current: string;
}) {
  return (
    <nav className="breadcrumb" aria-label="Навигационная цепочка">
      <a href={href}>{collection}</a>
      <span aria-hidden="true">/</span>
      <span aria-current="page">{current}</span>
    </nav>
  );
}
