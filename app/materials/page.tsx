import { PageIntro } from "@/components/editorial";
import { MaterialCatalogue } from "@/components/catalogues";
import { metadata as pageMeta } from "@/lib/metadata";

export const metadata = pageMeta(
  "Материалы",
  "Девять материалов скандинавской архитектуры: внешний вид, фактура и применение.",
  "/materials/",
  "nordic-courtyard",
);

export default function Materials() {
  return (
    <>
      <PageIntro title="Библиотека материалов">
        <p>
          Девять материалов из нашей коллекции. Рассмотрите их рисунок, фактуру
          и то, как они отражают свет.
        </p>
      </PageIntro>
      <section
        className="site-width catalogue-section"
        aria-label="Библиотека материалов"
      >
        <MaterialCatalogue />
      </section>
    </>
  );
}
