import { PageIntro } from "@/components/editorial";
import { ProjectCatalogue } from "@/components/catalogues";
import { metadata as pageMeta } from "@/lib/metadata";

export const metadata = pageMeta(
  "Проекты",
  "Шесть архитектурных предложений для жилья, гостиниц и культурных пространств.",
  "/projects/",
);

export default function Projects() {
  return (
    <>
      <PageIntro title="Архитектурная коллекция">
        <p>
          Шесть проектов жилых домов, бутик-отеля и выставочного пространства. У
          каждого своя связь с окружением.
        </p>
      </PageIntro>
      <section
        className="site-width catalogue-section"
        aria-label="Каталог проектов"
      >
        <ProjectCatalogue />
      </section>
    </>
  );
}
