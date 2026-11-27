"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useState } from "react";
import { services } from "@/content/services";

const inquiry = z.object({
  service: z.string().min(1, "Выберите услугу."),
  type: z.string().min(1, "Выберите тип объекта."),
  region: z.string(),
  area: z
    .string()
    .trim()
    .refine(
      (value) => !value || /^(?:[1-9]\d{0,5})(?:[.,]\d{1,2})?$/.test(value),
      "Введите положительную площадь в квадратных метрах.",
    ),
  budget: z.string(),
});
type Inquiry = z.infer<typeof inquiry>;

export function ContactForm() {
  const [checked, setChecked] = useState(false);
  const {
    register,
    formState: { errors },
    handleSubmit,
  } = useForm<Inquiry>({
    resolver: zodResolver(inquiry),
    defaultValues: { service: "", type: "", region: "", area: "", budget: "" },
  });
  const check = handleSubmit(
    () => setChecked(true),
    () => setChecked(false),
  );
  return (
    <form
      className="contact-form"
      noValidate
      onSubmit={(event) => event.preventDefault()}
      onChange={() => setChecked(false)}
    >
      <div className="form-grid">
        <div>
          <label htmlFor="service">Направление</label>
          <select
            id="service"
            aria-invalid={Boolean(errors.service)}
            aria-describedby={errors.service ? "service-error" : undefined}
            {...register("service")}
          >
            <option value="">Выберите направление</option>
            {services.map((service) => (
              <option key={service.slug} value={service.slug}>
                {service.name}
              </option>
            ))}
          </select>
          {errors.service && (
            <p id="service-error" className="field-error">
              {errors.service.message}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="type">Тип объекта</label>
          <select
            id="type"
            aria-invalid={Boolean(errors.type)}
            aria-describedby={errors.type ? "type-error" : undefined}
            {...register("type")}
          >
            <option value="">Выберите тип объекта</option>
            <option>Частный дом</option>
            <option>Гостиничные проекты</option>
            <option>Культурный или коммерческий объект</option>
            <option>Другое</option>
          </select>
          {errors.type && (
            <p id="type-error" className="field-error">
              {errors.type.message}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="region">Регион проекта</label>
          <select id="region" {...register("region")}>
            <option value="">Пока не определён</option>
            <option>Северо-Запад</option>
            <option>Центральная Россия</option>
            <option>Поволжье</option>
            <option>Юг и Северный Кавказ</option>
            <option>Урал</option>
            <option>Сибирь</option>
            <option>Дальний Восток</option>
            <option>За пределами России</option>
          </select>
        </div>
        <div>
          <label htmlFor="area">Ориентировочная площадь (м²)</label>
          <input
            id="area"
            inputMode="decimal"
            aria-invalid={Boolean(errors.area)}
            aria-describedby={errors.area ? "area-error" : undefined}
            {...register("area")}
          />
          {errors.area && (
            <p id="area-error" className="field-error">
              {errors.area.message}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="budget">Ориентировочный бюджет</label>
          <select id="budget" {...register("budget")}>
            <option value="">Выберите бюджет</option>
            <option>До 15 млн ₽</option>
            <option>15–30 млн ₽</option>
            <option>30–70 млн ₽</option>
            <option>Свыше 70 млн ₽</option>
            <option>Пока не определён</option>
          </select>
        </div>
      </div>
      <p id="inquiry-state" className="form-notice">
        Приём заявок пока недоступен. Параметры проекта можно проверить на этой
        странице. Поля контактов и сообщения отключены.
      </p>
      <fieldset disabled aria-describedby="inquiry-state" className="form-grid">
        <div>
          <label htmlFor="contact-name">Имя</label>
          <input id="contact-name" autoComplete="name" />
        </div>
        <div>
          <label htmlFor="contact-email">Электронная почта</label>
          <input id="contact-email" type="email" autoComplete="email" />
        </div>
        <div>
          <label htmlFor="contact-phone">Телефон (необязательно)</label>
          <input id="contact-phone" type="tel" autoComplete="tel" />
        </div>
        <div className="form-wide">
          <label htmlFor="contact-message">Описание проекта</label>
          <textarea id="contact-message" rows={4} />
        </div>
      </fieldset>
      <div className="form-actions">
        <button type="button" className="button" onClick={check}>
          Проверить параметры проекта
        </button>
        <button type="button" className="button" disabled>
          Отправить заявку
        </button>
      </div>
      {checked && (
        <p role="status">
          Параметры заполнены корректно. Приём заявок пока недоступен.
        </p>
      )}
    </form>
  );
}
