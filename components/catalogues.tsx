"use client";

import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { ProjectCard } from "@/components/editorial";
import { Photo } from "@/components/photo";
import { journal, readingTime } from "@/content/journal";
import { materials } from "@/content/materials";
import { projects } from "@/content/projects";

function Filters<T extends string>({
  name,
  options,
  value,
  onChange,
}: {
  name: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="filters" role="group" aria-label={name}>
      {options.map((item) => (
        <button
          type="button"
          key={item}
          aria-pressed={value === item}
          onClick={() => onChange(item)}
        >
          {item}
        </button>
      ))}
    </div>
  );
}

const projectFilters = [
  "Все проекты",
  "Жилая архитектура",
  "Гостиничные проекты",
  "Культура и бизнес",
] as const;
export function ProjectCatalogue() {
  const [filter, setFilter] =
    useState<(typeof projectFilters)[number]>("Все проекты");
  const items = projects.filter(
    (item) => filter === "Все проекты" || item.category === filter,
  );
  return (
    <>
      <Filters
        name="Категории проектов"
        options={projectFilters}
        value={filter}
        onChange={setFilter}
      />
      <p role="status" className="sr-only">
        Показано проектов: {items.length}
      </p>
      <div className="project-grid">
        {items.map((project) => (
          <ProjectCard
            key={project.slug}
            project={project}
            index={projects.indexOf(project)}
            heading="h2"
          />
        ))}
      </div>
    </>
  );
}

const materialFilters = [
  "Все материалы",
  "Древесина",
  "Камень и бетон",
  "Другие материалы",
] as const;
export function MaterialCatalogue() {
  const [filter, setFilter] =
    useState<(typeof materialFilters)[number]>("Все материалы");
  const items = materials.filter(
    (item) => filter === "Все материалы" || item.group === filter,
  );
  return (
    <>
      <Filters
        name="Категории материалов"
        options={materialFilters}
        value={filter}
        onChange={setFilter}
      />
      <p role="status" className="sr-only">
        Показано материалов: {items.length}
      </p>
      <div className="materials-grid">
        {items.map((item) => (
          <article key={item.id} id={item.id} className="material-entry">
            <Image
              src={`/images/materials/${item.id}.webp`}
              alt={`Фактура: ${item.name.toLowerCase()}`}
              width={512}
              height={512}
              unoptimized
            />
            <div>
              <p className="eyebrow">{item.group}</p>
              <h2>{item.name}</h2>
              <p>{item.description}</p>
              <dl>
                <div>
                  <dt>Внешний вид</dt>
                  <dd>{item.character}</dd>
                </div>
                <div>
                  <dt>Фактура</dt>
                  <dd>{item.touch}</dd>
                </div>
                <div>
                  <dt>Применение</dt>
                  <dd>{item.use}</dd>
                </div>
              </dl>
              <div className="material-related">
                {projects
                  .filter((project) => project.materials.includes(item.id))
                  .map((project) => (
                    <a href={`/projects/${project.slug}/`} key={project.slug}>
                      {project.name} <ArrowUpRight size={14} />
                    </a>
                  ))}
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

const journalFilters = [
  "Все статьи",
  "Архитектура",
  "Интерьеры",
  "Практика",
] as const;
export function JournalCatalogue() {
  const [filter, setFilter] =
    useState<(typeof journalFilters)[number]>("Все статьи");
  const items = journal.filter(
    (item) => filter === "Все статьи" || item.category === filter,
  );
  return (
    <>
      <Filters
        name="Категории журнала"
        options={journalFilters}
        value={filter}
        onChange={setFilter}
      />
      <p role="status" className="sr-only">
        Показано статей: {items.length}
      </p>
      <div className="journal-grid journal-index">
        {items.map((article) => (
          <article key={article.slug} className="journal-card">
            <a href={`/journal/${article.slug}/`}>
              <div>
                <Photo
                  slug={article.image[0]}
                  index={article.image[1]}
                  alt=""
                  sizes="(max-width: 720px) 100vw, 48vw"
                />
              </div>
              <p className="eyebrow">
                {article.category} · {readingTime(article)} мин чтения
              </p>
              <h2>{article.title}</h2>
              <p>{article.intro}</p>
              <span className="text-link">
                Читать статью <ArrowUpRight size={15} />
              </span>
            </a>
          </article>
        ))}
      </div>
    </>
  );
}
