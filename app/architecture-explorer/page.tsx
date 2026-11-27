import { PageIntro, TextLink } from "@/components/editorial";
import { Viewer } from "@/components/architecture/viewer";
import { metadata as pageMeta } from "@/lib/metadata";

export const metadata = pageMeta(
  "3D-обзор зданий",
  "Изучите шесть авторских 3D-моделей: ракурсы, помещения, этажи, разрезы, материалы и освещение.",
  "/architecture-explorer/",
);

export default function Explorer() {
  return (
    <>
      <PageIntro title="3D-обзор зданий">
        <p>
          Выберите здание, загляните в его помещения, откройте разрез или
          посмотрите, как освещение меняется с утра до ночи.
        </p>
      </PageIntro>
      <section className="explorer-section">
        <div className="site-width">
          <Viewer explorer />
        </div>
      </section>
      <section className="site-width section-space study-note">
        <h2>О моделях</h2>
        <div>
          <p>
            Из одной геометрии для каждого здания мы получили интерактивную
            модель, визуализации и схемы. На страницах проектов доступны галереи
            и чертежи.
          </p>
          <TextLink href="/projects/">Читать о проектах</TextLink>
        </div>
      </section>
    </>
  );
}
