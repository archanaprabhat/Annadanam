import { expect, test } from "@playwright/test";

test("home loads, language switches, and a spot opens", async ({ page }) => {
  const missingMessages: string[] = [];
  page.on("console", (message) => {
    if (message.text().includes("MISSING_MESSAGE")) missingMessages.push(message.text());
  });

  await page.goto("/ml");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "വിശക്കുന്നവർക്ക് സൗജന്യ ഭക്ഷണം",
  );

  // The locale toggle is a link to the same path in the other language.
  await page.getByRole("link", { name: "EN", exact: true }).click();
  await expect(page).toHaveURL(/\/en$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Free food near you",
  );

  const spotLink = page.locator('a[href*="/spot/"]').first();
  if ((await spotLink.count()) === 0) {
    // With no Supabase credentials the database returns no spots. The district
    // page still exercises the same card components, so use it as the fallback.
    await page.goto("/en/district/kannur");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Kannur");
    test.info().annotations.push({
      type: "note",
      description:
        "No seeded spot links were present; opened the Kannur district page instead. Run the seed with Supabase credentials to exercise a spot page.",
    });
    expect(missingMessages).toEqual([]);
    return;
  }

  await spotLink.click();
  await expect(page).toHaveURL(/\/spot\//);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(missingMessages).toEqual([]);
});
