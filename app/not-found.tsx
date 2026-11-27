import { PageIntro, TextLink } from "@/components/editorial";

export default function NotFound() {
  return (
    <>
      <PageIntro title="Страница не найдена" kicker="404">
        <p>
          Возможно, адрес изменился. Откройте коллекцию проектов или вернитесь
          на главную.
        </p>
      </PageIntro>
      <div className="site-width section-space system-links">
        <TextLink href="/projects/">Смотреть проекты</TextLink>
        <TextLink href="/">На главную</TextLink>
      </div>
    </>
  );
}
