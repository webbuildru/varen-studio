import { PageIntro, TextLink } from "@/components/editorial";
import { ContactForm } from "@/components/contact-form";
import { Photo } from "@/components/photo";
import { metadata as pageMeta } from "@/lib/metadata";

export const metadata = pageMeta(
  "Контакты",
  "Подготовьте параметры проекта для VAREN STUDIO. Приём заявок через сайт пока недоступен.",
  "/contact/",
  "skagen-retreat",
);

export default function Contact() {
  return (
    <>
      <PageIntro title="Связаться со студией">
        <p>
          Начните с того, что уже известно об участке, назначении и необходимой
          площади.
        </p>
      </PageIntro>
      <section className="site-width contact-layout">
        <ContactForm />
        <aside>
          <Photo
            slug="skagen-retreat"
            index={2}
            alt="Светлая деревянная кровля и терраса дома «Скаген»"
          />
          <TextLink href="/privacy/">О конфиденциальности</TextLink>
        </aside>
      </section>
    </>
  );
}
