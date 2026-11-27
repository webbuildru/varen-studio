import { PageIntro } from "@/components/editorial";
import { JournalCatalogue } from "@/components/catalogues";
import { metadata as pageMeta } from "@/lib/metadata";

export const metadata = pageMeta(
  "Журнал",
  "Статьи VAREN STUDIO о скандинавской архитектуре, интерьерах, природных материалах, свете и ландшафте.",
  "/journal/",
  "atelier-no-08",
);

export default function Journal() {
  return (
    <>
      <PageIntro title="Журнал">
        <p>Заметки о решениях, из которых складывается характер здания.</p>
      </PageIntro>
      <section
        className="site-width catalogue-section"
        aria-label="Статьи журнала"
      >
        <JournalCatalogue />
      </section>
    </>
  );
}
