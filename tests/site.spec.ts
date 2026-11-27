import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { projects } from "../content/projects";
import { services } from "../content/services";
import { journal } from "../content/journal";
import { angles, modes, times } from "../lib/architecture";

const routes = [
  "/",
  "/about/",
  "/projects/",
  "/architecture-explorer/",
  "/services/",
  "/materials/",
  "/journal/",
  "/contact/",
  "/privacy/",
  "/terms/",
  ...projects.map((item) => `/projects/${item.slug}/`),
  ...services.map((item) => `/services/${item.slug}/`),
  ...journal.map((item) => `/journal/${item.slug}/`),
];

test("static routes and all architecture resources resolve", async ({
  request,
}) => {
  for (const path of routes) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    const html = await response.text();
    expect(html, `language: ${path}`).toContain('<html lang="ru"');
    expect(html, `title: ${path}`).toMatch(
      /<title>[^<]*[А-Яа-яЁё][^<]*<\/title>/,
    );
  }
  expect((await request.get("/missing-varen-route/")).status()).toBe(404);
  for (const project of projects) {
    const response = await request.get(`/architecture/${project.slug}.json`);
    expect(response.ok()).toBe(true);
    const model = await response.json();
    expect(model.hotspots.length).toBeGreaterThanOrEqual(6);
    expect(model.parts.length).toBeGreaterThan(90);
    for (let index = 1; index <= project.images.length; index++) {
      const name = String(index).padStart(2, "0");
      expect(
        (await request.head(`/images/${project.slug}/${name}-large.webp`)).ok(),
      ).toBe(true);
    }
    for (const layer of [
      "section",
      "roof",
      "elevation",
      "materials",
      "organization",
      ...project.levels.map((_, i) => `plan-${i}`),
    ])
      expect(
        (await request.head(`/drawings/${project.slug}/${layer}.svg`)).ok(),
      ).toBe(true);
  }
});

test("editorial pages and project links work without JavaScript", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    javaScriptEnabled: false,
  });
  try {
    const page = await context.newPage();
    for (const path of routes) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(200);
      await expect(page.locator("main h1"), path).toBeVisible();
    }
    await page.goto("/");
    await page.getByRole("link", { name: "Смотреть проекты" }).click();
    await expect(page).toHaveURL(/\/projects\/$/);
    await expect(
      page.getByRole("heading", { name: "Архитектурная коллекция" }),
    ).toBeVisible();
  } finally {
    await context.close();
  }
});

test("catalogue filters, drawings, keyboard lightbox and inquiry validation", async ({
  page,
}) => {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  await page.goto("/projects/");
  await page
    .getByRole("button", { name: "Гостиничные проекты", exact: true })
    .click();
  await expect(page.locator(".project-card")).toHaveCount(1);
  await expect(page.locator(".project-card")).toContainText(
    "Бутик-отель «Норр»",
  );
  await page.goto("/materials/");
  await page.getByRole("button", { name: "Древесина", exact: true }).click();
  await expect(page.locator(".material-entry")).toHaveCount(3);
  await page.goto("/journal/");
  await page.getByRole("button", { name: "Интерьеры", exact: true }).click();
  await expect(page.locator(".journal-card")).toHaveCount(2);
  await page.goto("/projects/fjord-residence/");
  const opener = page.getByRole("button", {
    name: "Увеличить: Фасад со стороны воды",
  });
  await opener.click();
  const dialog = page.getByRole("dialog", {
    name: "Галерея: Резиденция у фьорда",
  });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(dialog.getByText("Подход через деревья")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(opener).toBeFocused();
  await page.getByRole("button", { name: "Увеличить: Разрез А–А" }).click();
  await expect(
    dialog.getByRole("img", { name: "Резиденция у фьорда — Разрез А–А" }),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "Закрыть галерею" }).click();
  await page.goto("/contact/");
  await page
    .getByRole("button", { name: "Проверить параметры проекта" })
    .click();
  await expect(page.getByText("Выберите услугу.")).toBeVisible();
  await page
    .getByLabel("Направление", { exact: true })
    .selectOption("architectural-design");
  await page.getByLabel("Тип объекта").selectOption("Частный дом");
  await page.getByLabel("Регион проекта").selectOption("Северо-Запад");
  await page.getByLabel("Ориентировочная площадь").fill("220,5");
  await page.getByLabel("Ориентировочный бюджет").selectOption("15–30 млн ₽");
  await page
    .getByRole("button", { name: "Проверить параметры проекта" })
    .click();
  await expect(page.getByRole("status")).toContainText(
    "Параметры заполнены корректно",
  );
  await expect(page.getByLabel("Электронная почта")).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "Отправить заявку" }),
  ).toBeDisabled();
  expect(problems).toEqual([]);
});

test("requested viewport widths, landscape and mobile menu", async ({
  page,
}) => {
  for (const width of [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920, 2560]) {
    await page.setViewportSize({ width, height: width > 1000 ? 900 : 844 });
    for (const path of [
      "/",
      "/projects/",
      "/projects/skagen-retreat/",
      "/contact/",
    ]) {
      await page.goto(path);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        `${path} at ${width}`,
      ).toBeLessThanOrEqual(width);
    }
  }
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Меню", exact: true });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Главное меню" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await trigger.click();
  await dialog.getByRole("link", { name: "Проекты", exact: true }).click();
  await expect(page).toHaveURL(/\/projects\/$/);
  await expect(dialog).toBeHidden();
  await page.setViewportSize({ width: 320, height: 844 });
  for (const path of [
    "/services/architectural-design/",
    "/journal/the-art-of-scandinavian-minimalism/",
    "/architecture-explorer/",
  ]) {
    await page.goto(path);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      path,
    ).toBeLessThanOrEqual(320);
  }
});

test("automated accessibility checks for the main reading and contact surfaces", async ({
  page,
}) => {
  for (const path of [
    "/",
    "/projects/",
    "/projects/fjord-residence/",
    "/materials/",
    "/journal/",
    "/contact/",
    "/architecture-explorer/",
  ]) {
    await page.goto(path);
    if (path === "/architecture-explorer/") {
      await expect(page.locator("[data-ready=true] canvas")).toBeVisible({
        timeout: 35_000,
      });
    }
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      result.violations.map(({ id, nodes }) => ({
        id,
        targets: nodes.map((node) => node.target),
      })),
      path,
    ).toEqual([]);
  }
});

test("all six models mount and their controls update the scene", async ({
  page,
}) => {
  test.setTimeout(330_000);
  const pageErrors: string[] = [];
  const loaded = new Set<string>();
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("request", (request) => {
    if (
      request.url().includes("/architecture/") &&
      request.url().endsWith(".json")
    )
      loaded.add(request.url().split("/").at(-1)!);
  });
  await page.goto("/architecture-explorer/?project=atelier-no-08");
  await expect(
    page.locator('[data-model="atelier-no-08"][data-ready="true"]'),
  ).toBeVisible({ timeout: 35_000 });
  expect([...loaded]).toEqual(["atelier-no-08.json"]);
  const modelButtons = page.locator(".model-index");
  for (const project of projects) {
    await modelButtons
      .getByRole("button", { name: project.name, exact: true })
      .click();
    const model = page.locator(
      `[data-model="${project.slug}"][data-ready="true"]`,
    );
    await expect(model).toBeVisible({ timeout: 35_000 });
    await expect(model.locator("canvas")).toBeVisible();
    await model.scrollIntoViewIfNeeded();
    const angle = page.getByLabel("Ракурс");
    for (const value of angles) await angle.selectOption(value);
    await expect(
      page.getByLabel("Помещение", { exact: true }).locator("option"),
    ).toHaveCount(3);
    await page.getByLabel("Помещение", { exact: true }).selectOption("1");
    const mode = page.getByLabel("Режим просмотра");
    for (const value of modes) {
      await mode.selectOption(value);
      await expect(model).toHaveAttribute("data-mode", value);
      if (value === "Floor View") {
        const floor = page.getByLabel("Этаж", { exact: true });
        await expect(floor.locator("option")).toHaveCount(
          project.levels.length,
        );
        await floor.selectOption(String(project.levels.length - 1));
      }
      if (value === "Section View")
        await page.getByLabel("Глубина разреза").press("ArrowRight");
      if (value === "Material View")
        await page
          .getByLabel("Выделить материал")
          .selectOption(project.materials[0]);
    }
    for (const value of times) {
      await page.getByLabel("Освещение").selectOption(value);
      await expect(model).toHaveAttribute("data-time", value);
    }
    const roof = page.getByRole("button", { name: "Кровля", exact: true });
    await page
      .getByRole("button", { name: "Сбросить настройки", exact: true })
      .click();
    await roof.click();
    await expect(roof).toHaveAttribute("aria-pressed", "false");
    await roof.click();
    const details = page.getByLabel("Детали здания");
    await expect(details.locator("option")).toHaveCount(7);
    await details.selectOption("0");
    await expect(page.locator(".hotspot-panel strong")).toBeVisible();
    if (project.slug === "skagen-retreat") {
      await details.selectOption({ label: "4. Минеральная штукатурка" });
      await expect(page.locator(".hotspot-panel strong")).toContainText(
        "· Штукатурка",
      );
    }
    const rotation = page.getByRole("button", { name: "Автовращение" });
    await rotation.click();
    await expect(rotation).toHaveAttribute("aria-pressed", "true");
    await rotation.click();
    await page.getByRole("button", { name: "Сбросить камеру" }).click();
    const box = await model.boundingBox();
    if (box) {
      await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.45);
      await page.mouse.down();
      await page.mouse.move(
        box.x + box.width * 0.6,
        box.y + box.height * 0.45,
        { steps: 5 },
      );
      await page.mouse.up();
    }
  }
  expect(loaded.size).toBe(6);
  expect(pageErrors).toEqual([]);
  await page
    .getByRole("button", { name: "На весь экран", exact: true })
    .click();
  await expect
    .poll(() => page.evaluate(() => Boolean(document.fullscreenElement)))
    .toBe(true);
  await page
    .getByRole("button", { name: "Выйти из полноэкранного режима" })
    .click();
});

test("model loading failure offers retry", async ({ page }) => {
  await page.route(
    "**/architecture/fjord-residence.json",
    (route) => route.fulfill({ status: 503, body: "Unavailable" }),
    { times: 1 },
  );
  await page.goto("/architecture-explorer/");
  await expect(
    page.getByText("Не удалось загрузить модель.", {
      exact: false,
    }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Перезагрузить модель" }).click();
  await expect(
    page.locator('[data-model="fjord-residence"][data-ready="true"]'),
  ).toBeVisible({ timeout: 35_000 });
});

test("WebGL fallback and lost context recovery", async ({ page }) => {
  const fallbackPage = await page.context().newPage();
  await fallbackPage.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value(this: HTMLCanvasElement, type: string, options: unknown) {
        return type === "webgl2"
          ? null
          : Reflect.apply(getContext, this, [type, options]);
      },
    });
  });
  await fallbackPage.goto("/architecture-explorer/");
  await expect(
    fallbackPage.getByText("WebGL 2 недоступен", { exact: false }),
  ).toBeVisible();
  await expect(
    fallbackPage.getByRole("link", { name: "О проекте" }),
  ).toBeVisible();
  await fallbackPage.close();

  await page.goto("/architecture-explorer/");
  const canvas = page.locator("[data-ready=true] canvas");
  await expect(canvas).toBeVisible({ timeout: 35_000 });
  const supported = await canvas.evaluate((element: HTMLCanvasElement) => {
    const extension = element
      .getContext("webgl2")
      ?.getExtension("WEBGL_lose_context");
    if (!extension) return false;
    extension.loseContext();
    return true;
  });
  expect(supported).toBe(true);
  await expect(
    page.getByText("Работа 3D-просмотра прервана.", { exact: false }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Перезагрузить модель" }).click();
  await expect(canvas).toBeVisible({ timeout: 35_000 });
});

test("mobile touch mode permits a two-finger zoom", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  try {
    const url = process.env.VAREN_TEST_URL ?? "http://127.0.0.1:4173";
    await page.goto(`${url}/architecture-explorer/?project=skagen-retreat`);
    const scene = page.locator("[data-ready=true] canvas");
    await scene.scrollIntoViewIfNeeded({ timeout: 35_000 });
    await expect(
      page.getByRole("button", { name: "Включить сенсорное управление" }),
    ).toHaveAttribute("aria-pressed", "false");
    await page
      .getByRole("button", { name: "Включить сенсорное управление" })
      .tap();
    await expect(
      page.getByRole("button", { name: "Вернуть прокрутку страницы" }),
    ).toHaveAttribute("aria-pressed", "true");
    const bounds = await scene.boundingBox();
    expect(bounds).not.toBeNull();
    if (!bounds) return;
    const reference = await scene.screenshot();
    const touch = await context.newCDPSession(page);
    const x = bounds.x + bounds.width / 2;
    const y = bounds.y + bounds.height / 2;
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [
        { id: 1, x: x - 25, y },
        { id: 2, x: x + 25, y },
      ],
    });
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [
        { id: 1, x: x - 63, y },
        { id: 2, x: x + 63, y },
      ],
    });
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await expect
      .poll(async () => (await scene.screenshot()).equals(reference))
      .toBe(false);
    await page
      .getByRole("button", { name: "Вернуть прокрутку страницы" })
      .tap();
    await expect(
      page.getByRole("button", { name: "Включить сенсорное управление" }),
    ).toHaveAttribute("aria-pressed", "false");
    for (const project of projects) {
      await page
        .locator(".model-index")
        .getByRole("button", { name: project.name, exact: true })
        .tap();
      await expect(
        page.locator(
          `[data-model="${project.slug}"][data-ready="true"] canvas`,
        ),
      ).toBeVisible({ timeout: 35_000 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(390);
    }
    await page.setViewportSize({ width: 844, height: 390 });
    await expect(page.locator("[data-ready=true] canvas")).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(844);
  } finally {
    await context.close();
  }
});

test("roof, section, materials, lighting and keyboard controls change actual frames", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/architecture-explorer/?project=fjord-residence");
  const canvas = page.locator("[data-ready=true] canvas");
  await canvas.scrollIntoViewIfNeeded({ timeout: 35_000 });

  async function changesFrame(change: () => Promise<unknown>) {
    await canvas.scrollIntoViewIfNeeded();
    const before = await canvas.screenshot();
    await change();
    await canvas.scrollIntoViewIfNeeded();
    await expect
      .poll(async () => (await canvas.screenshot()).equals(before))
      .toBe(false);
  }

  await changesFrame(() => canvas.press("ArrowRight"));
  await changesFrame(() =>
    page.getByRole("button", { name: "Приблизить" }).click(),
  );
  await changesFrame(() =>
    page.getByRole("button", { name: "Отдалить" }).click(),
  );
  await changesFrame(() =>
    page.getByRole("button", { name: "Кровля", exact: true }).click(),
  );
  await changesFrame(() =>
    page.getByLabel("Режим просмотра").selectOption("Section View"),
  );
  await changesFrame(() =>
    page.getByLabel("Глубина разреза").press("ArrowRight"),
  );
  await changesFrame(() =>
    page.getByLabel("Режим просмотра").selectOption("Exploded View"),
  );
  await changesFrame(() =>
    page.getByLabel("Режим просмотра").selectOption("Wireframe"),
  );
  await page.getByLabel("Режим просмотра").selectOption("Material View");
  await changesFrame(() =>
    page.getByLabel("Выделить материал").selectOption("oak"),
  );
  await changesFrame(() => page.getByLabel("Освещение").selectOption("Night"));
});
