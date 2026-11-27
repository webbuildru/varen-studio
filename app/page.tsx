import { ArrowDown, ArrowUpRight } from "lucide-react";
import { ContactBand, ProjectCard, TextLink } from "@/components/editorial";
import { Photo } from "@/components/photo";
import { Viewer } from "@/components/architecture/viewer";
import { featured, projects } from "@/content/projects";
import { services } from "@/content/services";
import { journal } from "@/content/journal";

export default function Home() {
  return (
    <>
      <section className="home-hero" data-enter>
        <Photo
          slug={featured.slug}
          alt="Резиденция из дуба и природного камня на берегу фьорда"
          priority
          portrait
          sizes="100vw"
          className="hero-image"
        />
        <div className="hero-shade" />
        <div className="site-width home-hero-inner">
          <div className="hero-copy">
            <p className="eyebrow">Архитектура и дизайн интерьеров</p>
            <h1>
              Архитектура
              <br />
              <em>в гармонии.</em>
            </h1>
            <a href="/projects/" className="hero-cta">
              Смотреть проекты <ArrowUpRight size={18} />
            </a>
          </div>
          <div className="hero-foot">
            <a href="#studio-statement" aria-label="Перейти к манифесту студии">
              <ArrowDown size={20} />
            </a>
            <a href="/projects/fjord-residence/">
              Резиденция у фьорда <span> / </span> Архитектура у воды
            </a>
          </div>
        </div>
      </section>
      <section
        id="studio-statement"
        className="site-width statement section-space"
      >
        <p className="eyebrow section-label">Студия</p>
        <div>
          <h2>
            Пространство вне времени.
            <br />
            <em>Характер Севера.</em>
          </h2>
          <p>
            Мы проектируем здания и интерьеры, опираясь на характер места.
            Начинаем с линии света, стыка дерева и камня, рельефа участка.
          </p>
          <TextLink href="/about/">О подходе студии</TextLink>
        </div>
      </section>
      <section className="site-width section-space collection">
        <div className="section-heading">
          <h2>Избранные проекты</h2>
          <TextLink href="/projects/">Вся коллекция</TextLink>
        </div>
        <div className="project-grid">
          {projects.map((item, index) => (
            <ProjectCard key={item.slug} project={item} index={index} />
          ))}
        </div>
      </section>
      <section className="dark-field section-space">
        <div className="site-width">
          <div className="section-heading align-start">
            <div>
              <p className="eyebrow">3D-обзор зданий</p>
              <h2>Внутри здания</h2>
            </div>
            <p>
              Рассмотрите фасад со стороны воды, загляните в двухсветную
              гостиную или снимите кровлю, чтобы изучить планировку.
            </p>
          </div>
          <Viewer project={featured} />
        </div>
      </section>
      <section className="site-width section-space approach">
        <div className="approach-image">
          <Photo
            slug="nordic-courtyard"
            index={3}
            alt="Гостиная с отделкой из травертина и дуба, выходящая во внутренний сад"
            sizes="(max-width: 720px) 100vw, 55vw"
          />
        </div>
        <div>
          <p className="eyebrow">Материалы и подход</p>
          <h2>
            В основе —
            <br />
            характер места
          </h2>
          <p>
            Мы изучаем участок в плане и разрезе, затем переходим к масштабу
            комнаты и фактуре отделки. При выборе материалов смотрим, как они
            стыкуются, меняются со временем и отражают свет.
          </p>
          <TextLink href="/materials/">Смотреть библиотеку материалов</TextLink>
        </div>
      </section>
      <section className="site-width section-space service-home">
        <div className="section-heading">
          <h2>Направления работы</h2>
          <TextLink href="/services/">Все услуги</TextLink>
        </div>
        <div className="index-list">
          {services.map((service) => (
            <a href={`/services/${service.slug}/`} key={service.slug}>
              <span>{service.name}</span>
              <ArrowUpRight size={24} />
            </a>
          ))}
        </div>
      </section>
      <section className="site-width section-space journal-home">
        <div className="section-heading">
          <h2>Из журнала</h2>
          <TextLink href="/journal/">Читать журнал</TextLink>
        </div>
        <div className="journal-grid">
          {journal.slice(0, 3).map((article) => (
            <article className="journal-card" key={article.slug}>
              <a href={`/journal/${article.slug}/`}>
                <div>
                  <Photo
                    slug={article.image[0]}
                    index={article.image[1]}
                    alt=""
                    sizes="(max-width: 720px) 100vw, 33vw"
                  />
                </div>
                <p className="eyebrow">{article.category}</p>
                <h3>{article.title}</h3>
              </a>
            </article>
          ))}
        </div>
      </section>
      <ContactBand />
    </>
  );
}
