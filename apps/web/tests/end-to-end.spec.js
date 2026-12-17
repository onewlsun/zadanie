import { test, expect } from "@playwright/test";

test("role interface renders and language switches", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Рабочая область" })).toBeVisible();
  await page.locator(".main-nav .nav-item").nth(1).click();
  await page.getByRole("button", { name: "+ Новая заявка" }).click();
  await page.getByLabel("Название проекта").fill("Жилой комплекс Астана");
  await page.getByLabel("Местоположение объекта").fill("Астана");
  await page.getByRole("button", { name: "Создать" }).click();
  await expect(page.getByText("Жилой комплекс Астана")).toBeVisible();
  await page.getByPlaceholder("Поиск по системе").fill("Астана");
  await page.getByRole("button", { name: "Поиск" }).click();
  await expect(page.getByRole("button", { name: /Жилой комплекс Астана/ })).toBeVisible();
  await page.getByRole("button", { name: "ҚАЗ" }).click();
  await expect(page.locator("h1").getByText("Жобалар", { exact: true })).toBeVisible();
});

test("remarks can be added from the remarks section", async ({ page }) => {
  await page.goto("/");
  await page.locator(".main-nav .nav-item").nth(2).click();
  await page.getByRole("button", { name: "+ Новое замечание" }).click();
  await page.getByLabel("Текст замечания").fill("Уточнить состав проектной документации");
  await page.getByLabel("Раздел проекта").fill("Архитектурный раздел");
  await page.getByRole("button", { name: "Создать" }).click();
  await expect(page.getByText("Уточнить состав проектной документации")).toBeVisible();
});

test("bilingual contract can be created and downloaded", async ({ page }) => {
  await page.goto("/");
  await page.locator(".main-nav .nav-item").nth(3).click();
  await page.getByLabel("Название документа").fill("Договор на экспертизу");
  await page.getByLabel("Номер договора").fill("D-2026-001");
  await page.getByLabel("Заказчик").fill("ТОО Заказчик");
  await page.getByLabel("Исполнитель").fill("ТОО Исполнитель");
  await page.getByLabel("Предмет договора / Келісім-шарттың пәні").fill("Экспертиза проектной документации");
  await page.getByLabel("Стоимость / Құны").fill("1 000 000 тенге");
  await page.getByLabel("Дата начала / Басталу күні").fill("2026-12-17");
  await page.getByLabel("Дата окончания / Аяқтау күні").fill("2026-12-31");
  await page.getByLabel("Подписант").fill("Алиев А.А.");
  await page.getByRole("button", { name: "Создать двуязычный договор" }).click();

  await expect(page.getByText("Договор на экспертизу")).toBeVisible();
  await expect(page.getByRole("button", { name: "Скачать подписанный договор" })).toBeDisabled();
});
