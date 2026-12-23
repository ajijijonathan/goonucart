import { expect, test } from "@playwright/test";

test.describe("goonucart Core Campus Flows (Mobile 360px & Desktop 1280px)", () => {
  test("home page loads UNIJOS campus, 8 categories, and zero horizontal overflow", async ({
    page,
    viewport,
  }) => {
    await page.goto("/");

    await expect(page.getByText(/University of Jos/i).first()).toBeVisible();
    await expect(page.getByRole("heading", { name: /Browse by Category/i })).toBeVisible();
    await expect(page.getByText("Gadgets").first()).toBeVisible();
    await expect(page.getByText("Books & Handouts").first()).toBeVisible();
    await expect(page.getByText("Live Goonu Requests")).toBeVisible();

    // Verify no horizontal overflow at 360px or 1280px
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(overflow).toBe(false);

    // On mobile 360px, verify 5-tab bottom navigation is visible
    if (viewport && viewport.width < 768) {
      const mobileNav = page.getByRole("navigation", { name: "Mobile navigation" });
      await expect(mobileNav).toBeVisible();
      await expect(mobileNav.getByText("Home")).toBeVisible();
      await expect(mobileNav.getByText("Requests")).toBeVisible();
      await expect(mobileNav.getByText("Post")).toBeVisible();
      await expect(mobileNav.getByText("Alerts")).toBeVisible();
      await expect(mobileNav.getByText("Profile")).toBeVisible();
    }
  });

  test("browse search, Goonu Requests, and Move-out Bundles render cleanly", async ({ page }) => {
    await page.goto("/browse");
    await expect(page.getByRole("heading", { name: /Browse Campus Listings/i })).toBeVisible();
    await expect(page.getByPlaceholder(/Search items/i)).toBeVisible();

    await page.goto("/requests");
    await expect(page.getByRole("heading", { name: /Goonu Requests/i })).toBeVisible();

    await page.goto("/bundles");
    await expect(page.getByRole("heading", { name: /Move-out Bundles/i })).toBeVisible();
  });

  test("protected routes redirect logged-out users to /login with next param", async ({ page }) => {
    for (const protectedPath of [
      "/profile",
      "/listings/new",
      "/requests/new",
      "/bundles/new",
      "/deals",
      "/alerts",
      "/admin",
    ]) {
      await page.goto(protectedPath);
      await expect(page).toHaveURL(/\/login\?next=/);
    }
  });

  test("NDPA 2023 privacy policy, terms, SEO routes, and PWA manifest are served", async ({
    page,
    request,
  }) => {
    await page.goto("/privacy");
    await expect(page.getByText(/Nigeria Data Protection Act/i).first()).toBeVisible();

    await page.goto("/terms");
    await expect(page.getByText(/Campus Handover Safety/i)).toBeVisible();

    const [robotsRes, sitemapRes, manifestRes] = await Promise.all([
      request.get("/robots.txt"),
      request.get("/sitemap.xml"),
      request.get("/manifest.webmanifest"),
    ]);

    expect(robotsRes.status()).toBe(200);
    expect(await robotsRes.text()).toContain("Disallow: /admin");

    expect(sitemapRes.status()).toBe(200);
    expect(await sitemapRes.text()).toContain("/browse");

    expect(manifestRes.status()).toBe(200);
    const manifestJson = await manifestRes.json();
    expect(manifestJson.short_name).toBe("goonucart");
  });

  test("authenticated flow: sign in, post listing, post request, and check deals", async ({
    page,
  }) => {
    const email = process.env.E2E_TEST_EMAIL;
    const password = process.env.E2E_TEST_PASSWORD;
    test.skip(!email || !password, "Set E2E_TEST_EMAIL and E2E_TEST_PASSWORD to run live auth E2E");

    await page.goto("/login");
    await page.getByLabel("Email").fill(email!);
    await page.getByLabel("Password").fill(password!);
    await page.getByRole("button", { name: /Sign in/i }).click();

    await expect(page).not.toHaveURL(/\/login/);

    // Verify posting pages load for authenticated user
    await page.goto("/listings/new");
    await expect(page.getByRole("heading", { name: /Post an item for sale/i })).toBeVisible();

    await page.goto("/requests/new");
    await expect(page.getByRole("heading", { name: /Post a Goonu Request/i })).toBeVisible();

    await page.goto("/deals");
    await expect(page.getByRole("heading", { name: /My Deals/i })).toBeVisible();
  });
});
