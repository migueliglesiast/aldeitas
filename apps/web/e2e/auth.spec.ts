import { test, expect } from "@playwright/test";

function uniqueUser() {
  const suffix = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  return {
    username: `e2e${suffix}`,
    email: `e2e${suffix}@example.com`,
    password: "sup3rsecret",
    hotel: `Hotel ${suffix}`,
  };
}

async function signUp(page: import("@playwright/test").Page, user: ReturnType<typeof uniqueUser>) {
  await page.goto("/sign-up");
  await page.getByPlaceholder("Username").fill(user.username);
  await page.getByPlaceholder("Email").fill(user.email);
  await page.getByPlaceholder("Password").fill(user.password);
  await page.getByPlaceholder("Name of hotel").fill(user.hotel);
  for (let i = 0; i < 3; i++) {
    await page.getByRole("button", { name: "Next" }).click();
  }
  await page.getByRole("button", { name: "Finish" }).click();
  await page.waitForURL("**/");
  // New hosts get the onboarding slideshow on their first visit.
  const onboarding = page.getByRole("dialog");
  await onboarding.getByRole("button", { name: "Close" }).click();
  await expect(onboarding).toBeHidden();
}

async function signOut(page: import("@playwright/test").Page, user: ReturnType<typeof uniqueUser>) {
  await page.getByRole("button", { name: `Account menu for ${user.username}` }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
}

test("a host can sign up, stay signed in, sign out and sign back in", async ({ page }) => {
  const user = uniqueUser();

  await signUp(page, user);
  await expect(page.getByRole("link", { name: "Open host dashboard" })).toBeVisible();

  await signOut(page, user);
  await expect(page.getByRole("link", { name: "Hosting portal" })).toBeVisible();

  await page.goto("/sign-in");
  await page.getByPlaceholder("Email or username").fill(user.username);
  await page.getByPlaceholder("Password").fill(user.password);
  await page.getByRole("button", { name: /^(Sign in|Iniciar sesión)$/ }).click();
  await page.waitForURL("**/");

  await expect(page.getByRole("link", { name: "Open host dashboard" })).toBeVisible();
});

test("sign in rejects a wrong password", async ({ page }) => {
  const user = uniqueUser();
  await signUp(page, user);
  await signOut(page, user);
  await expect(page.getByRole("link", { name: "Hosting portal" })).toBeVisible();

  await page.goto("/sign-in");
  await page.getByPlaceholder("Email or username").fill(user.username);
  await page.getByPlaceholder("Password").fill("wrong-password");
  await page.getByRole("button", { name: /^(Sign in|Iniciar sesión)$/ }).click();

  await expect(page.getByText("Invalid credentials")).toBeVisible();
  await expect(page).toHaveURL(/\/sign-in$/);
});
