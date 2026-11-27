import { ArrowUpRight } from "lucide-react";
import { ContactBand, PageIntro } from "@/components/editorial";
import { Photo } from "@/components/photo";
import { services } from "@/content/services";
import { metadata as pageMeta } from "@/lib/metadata";

export const metadata = pageMeta(
  "Услуги",
  "Шесть направлений работы VAREN STUDIO в архитектуре, дизайне интерьеров, работе с ландшафтом и визуализации.",
  "/services/",
  "nordic-courtyard",
);

export default function Services() {
  return (
    <>
      <PageIntro title="Направления работы">
        <p>От планировки участка до материала, которого касается рука.</p>
      </PageIntro>
      <section className="site-width service-list">
        {services.map((item, index) => (
          <article key={item.slug}>
            <a href={`/services/${item.slug}/`}>
              <div className="service-photo">
                <Photo
                  slug={item.image[0]}
                  index={item.image[1]}
                  alt=""
                  sizes="(max-width: 720px) 100vw, 34vw"
                />
              </div>
              <div>
                <p className="eyebrow">
                  Направление {String(index + 1).padStart(2, "0")}
                </p>
                <h2>{item.name}</h2>
                <p>{item.intro}</p>
              </div>
              <ArrowUpRight size={28} />
            </a>
          </article>
        ))}
      </section>
      <ContactBand />
    </>
  );
}
