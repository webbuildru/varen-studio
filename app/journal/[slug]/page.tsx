import { notFound } from "next/navigation";
import { Breadcrumb, TextLink } from "@/components/editorial";
import { Photo } from "@/components/photo";
import { journal, readingTime } from "@/content/journal";
import { projects } from "@/content/projects";
import { metadata as pageMeta, siteUrl } from "@/lib/metadata";

type Params = { params: Promise<{ slug: string }> };
export function generateStaticParams() {
  return journal.map(({ slug }) => ({ slug }));
}
export async function generateMetadata({ params }: Params) {
  const { slug } = await params,
    item = journal.find((article) => article.slug === slug);
  if (!item) return {};
  const meta = pageMeta(
    item.title,
    item.intro,
    `/journal/${slug}/`,
    item.image[0],
  );
  return {
    ...meta,
    openGraph: {
      ...meta.openGraph,
      type: "article" as const,
      publishedTime: item.date,
      section: item.category,
    },
  };
}

export default async function Article({ params }: Params) {
  const { slug } = await params;
  const item = journal.find((article) => article.slug === slug);
  if (!item) notFound();
  const formatted = new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(item.date));
  const related = journal
    .filter(
      (article) => article.slug !== slug && article.category === item.category,
    )
    .slice(0, 2);
  const project = projects.find((p) => p.slug === item.image[0])!;
  const data = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: item.title,
    inLanguage: "ru",
    datePublished: item.date,
    author: { "@type": "Organization", name: "VAREN STUDIO" },
    ...(siteUrl
      ? {
          image: `${siteUrl}/images/${item.image[0]}/share.jpg`,
          url: `${siteUrl}/journal/${slug}/`,
        }
      : {}),
  };
  return (
    <>
      <article className="article-page">
        <header className="site-width article-header" data-enter>
          <Breadcrumb
            collection="Журнал"
            href="/journal/"
            current={item.category}
          />
          <p className="eyebrow">
            {item.category} · <time dateTime={item.date}>{formatted}</time> ·{" "}
            {readingTime(item)} мин чтения
          </p>
          <h1>{item.title}</h1>
          <p className="intro-copy">{item.intro}</p>
        </header>
        <div className="site-width wide-plate">
          <Photo
            slug={item.image[0]}
            index={item.image[1]}
            alt={`${project.name}: ${project.images[item.image[1]]}`}
            priority
            sizes="100vw"
          />
        </div>
        <div className="article-body">
          {item.sections.map(([title, paragraphs], index) => (
            <section key={title}>
              <h2>{title}</h2>
              {paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
              {index === 1 && (
                <figure>
                  <Photo
                    slug={project.slug}
                    index={item.image[1] === 4 ? 1 : 4}
                    alt={`${project.name}: ${project.images[item.image[1] === 4 ? 1 : 4]}`}
                  />
                  <figcaption>
                    <a href={`/projects/${project.slug}/`}>{project.name}</a>
                  </figcaption>
                </figure>
              )}
            </section>
          ))}
        </div>
      </article>
      <section className="site-width section-space">
        <div className="section-heading">
          <h2>Читайте также</h2>
          <TextLink href="/journal/">Все статьи</TextLink>
        </div>
        <div className="index-list">
          {related.map((article) => (
            <TextLink href={`/journal/${article.slug}/`} key={article.slug}>
              {article.title}
            </TextLink>
          ))}
        </div>
      </section>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(data).replace(/</g, "\\u003c"),
        }}
      />
    </>
  );
}
