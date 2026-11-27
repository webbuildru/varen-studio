"use client";

export default function ErrorState({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <section className="site-width page-intro">
      <h1>Страница не открылась</h1>
      <p>Попробуйте открыть её снова или вернитесь на главную.</p>
      <div className="system-links">
        <button type="button" className="button" onClick={reset}>
          Повторить попытку
        </button>
        <a href="/">На главную</a>
      </div>
    </section>
  );
}
