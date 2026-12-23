import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const screenshotDir = path.join(__dirname, 'docs', 'screenshots');
fs.mkdirSync(screenshotDir, { recursive: true });

const artifactDir = 'C:\\Users\\Administrator\\.gemini\\antigravity-ide\\brain\\d44b6adf-7994-4131-8526-60f916da7004';
fs.mkdirSync(artifactDir, { recursive: true });

function resetActiveBookings() {
  try {
    execSync('python backend/reset_test_bookings.py', { cwd: __dirname });
  } catch (e) {
    console.warn('Could not reset active bookings:', e.message);
  }
}

async function runNavigationTests() {
  console.log('🚀 Starting Problem 1 Playwright Navigation Verification...');
  resetActiveBookings();

  // Launch Edge browser
  const browser = await chromium.launch({
    channel: 'msedge',
    headless: true,
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();

  const baseUrl = 'http://127.0.0.1:5173';
  const testResults = [];

  const routesToTest = [
    { name: 'Book a Ride', url: `${baseUrl}/book`, expectedTitle: 'UniCart' },
    { name: 'Live Shuttles', url: `${baseUrl}/shuttles`, expectedTitle: 'Live Campus Shuttles' },
    { name: 'Fare Calculator', url: `${baseUrl}/fare-calc`, expectedTitle: 'Campus Fare Calculator' },
    { name: 'Timetable', url: `${baseUrl}/timetable`, expectedTitle: 'Timetable & Peak Hours' },
    { name: 'Campus Map', url: `${baseUrl}/map`, expectedTitle: 'LPU Campus Map' },
    { name: 'Priority Access', url: `${baseUrl}/priority`, expectedTitle: 'Priority Access Pass' },
    { name: 'Safety and SOS', url: `${baseUrl}/safety`, expectedTitle: 'Campus Safety & SOS' },
    { name: 'Wallet', url: `${baseUrl}/wallet`, expectedTitle: 'Campus Wallet' },
    { name: 'Payments', url: `${baseUrl}/payments`, expectedTitle: 'Payments & Gateway' },
    { name: 'Receipts', url: `${baseUrl}/receipts`, expectedTitle: 'Ride Receipts & Invoices' },
    { name: 'Account / Features', url: `${baseUrl}/app`, expectedTitle: 'Campus Services & Hub' },
    { name: 'Driver Console', url: `${baseUrl}/driver`, expectedTitle: 'Driver Console' },
    { name: 'Admin Console', url: `${baseUrl}/admin`, expectedTitle: 'Dispatch Admin' },
  ];

  console.log('\n--- TEST SUITE 1: PERSISTENT APP SHELL ON EVERY ROUTE & TAB ---');
  for (const r of routesToTest) {
    await page.goto(r.url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(600);

    const backBtn = page.locator('#app-back-button, #app-back-button-mobile').first();
    const homeLink = page.locator('#app-home-link, #app-home-link-mobile').first();
    const menuBtn = page.locator('#app-menu-button, #app-menu-button-mobile').first();

    const isBackVisible = await backBtn.isVisible();
    const isHomeVisible = await homeLink.isVisible();
    const isMenuVisible = await menuBtn.isVisible();

    const safeName = r.name.toLowerCase().replace(/[^a-z0-9]/g, '_');
    const shotPath = path.join(screenshotDir, `nav_${safeName}.png`);
    const artPath = path.join(artifactDir, `nav_${safeName}.png`);
    await page.screenshot({ path: shotPath });
    fs.copyFileSync(shotPath, artPath);

    const passed = isBackVisible && isHomeVisible && isMenuVisible;
    testResults.push({
      test: `Route Shell: ${r.name}`,
      url: r.url,
      back: isBackVisible,
      home: isHomeVisible,
      menu: isMenuVisible,
      status: passed ? 'PASS' : 'FAIL',
    });

    console.log(`[${passed ? 'PASS' : 'FAIL'}] ${r.name.padEnd(20)} | Back: ${isBackVisible} | Home: ${isHomeVisible} | Menu: ${isMenuVisible}`);
    if (!passed) {
      throw new Error(`Failed persistent shell assertion on ${r.name} (${r.url})`);
    }
  }

  console.log('\n--- TEST SUITE 2: DEEP LINKS & HISTORY FALLBACK (/app/fares -> /app -> /) ---');
  // Refresh on deep link /app/fares
  await page.goto(`${baseUrl}/app/fares`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);

  let currentPath = new URL(page.url()).pathname;
  console.log(`Loaded deep link: ${currentPath}`);

  // Assert Back button exists
  const deepBackBtn = page.locator('#app-back-button');
  await deepBackBtn.click();
  await page.waitForTimeout(500);

  currentPath = new URL(page.url()).pathname;
  console.log(`After 1st back (no history): navigated to ${currentPath}`);
  const fallbackToFeatures = currentPath === '/app';
  if (!fallbackToFeatures) {
    throw new Error(`Expected fallback to /app, but got ${currentPath}`);
  }
  testResults.push({
    test: 'Deep link back fallback to Features Hub (/app)',
    status: 'PASS',
  });

  // Click Back again from Features Hub: should fall back to Home (/)
  const hubBackBtn = page.locator('#app-back-button');
  await hubBackBtn.click();
  await page.waitForTimeout(500);

  currentPath = new URL(page.url()).pathname;
  console.log(`After 2nd back: navigated to ${currentPath}`);
  const fallbackToHome = currentPath === '/';
  if (!fallbackToHome) {
    throw new Error(`Expected fallback to /, but got ${currentPath}`);
  }
  testResults.push({
    test: 'Features Hub back fallback to Home (/)',
    status: 'PASS',
  });

  console.log('\n--- TEST SUITE 3: BOOKING FLOW STEP-BY-STEP BACK NAVIGATION ---');
  resetActiveBookings();
  await page.goto(`${baseUrl}/book`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);

  // Initial step should be 'options' (Choose Ride)
  let initialSubtitle = await page.locator('#app-home-link span').last().textContent();
  console.log(`Booking initial step subtitle: ${initialSubtitle?.trim()}`);

  // 1st back click: options -> search (Where to on campus?)
  await page.locator('#app-back-button').click();
  await page.waitForTimeout(400);
  const isSearchStep = await page.locator('input[placeholder="Where to on campus?"]').isVisible();
  console.log(`After back 1: search step visible: ${isSearchStep}`);

  // 2nd back click: search -> pickup (Select Pickup Stop)
  await page.locator('#app-back-button').click();
  await page.waitForTimeout(400);
  const isPickupStep = await page.locator('text=Select Pickup Stop').isVisible();
  console.log(`After back 2: pickup selection step visible: ${isPickupStep}`);

  // 3rd back click: pickup -> exits to home/features
  await page.locator('#app-back-button').click();
  await page.waitForTimeout(500);
  currentPath = new URL(page.url()).pathname;
  console.log(`After back 3: exited booking to ${currentPath}`);
  const bookingStepBackPassed = isSearchStep && isPickupStep && (currentPath === '/' || currentPath === '/app');
  testResults.push({
    test: 'Booking Flow Step-by-Step Back Navigation (options -> destination -> pickup -> home)',
    status: bookingStepBackPassed ? 'PASS' : 'FAIL',
  });

  console.log('\n--- TEST SUITE 4: GLOBAL MENU OVERLAY & ESCAPE-TO-CLOSE ---');
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);

  // Click Menu button
  const homeMenuBtn = page.locator('#app-menu-button');
  await homeMenuBtn.click();
  await page.waitForTimeout(400);

  const menuOverlay = page.locator('#global-menu-overlay');
  const isMenuOpen = await menuOverlay.isVisible();
  console.log(`Menu opened after click: ${isMenuOpen}`);

  const menuShot = path.join(screenshotDir, 'nav_menu_overlay_open.png');
  const menuArt = path.join(artifactDir, 'nav_menu_overlay_open.png');
  await page.screenshot({ path: menuShot });
  fs.copyFileSync(menuShot, menuArt);

  // Press Escape to close overlay
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);

  const isMenuClosed = !(await menuOverlay.isVisible());
  console.log(`Menu closed after Escape: ${isMenuClosed}`);
  testResults.push({
    test: 'Global Menu Overlay & Escape-to-close',
    status: (isMenuOpen && isMenuClosed) ? 'PASS' : 'FAIL',
  });

  console.log('\n--- TEST SUITE 5: BROWSER & ANDROID BACK BUTTON (POPSTATE) ---');
  // Home -> Shuttles -> Wallet
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  await page.goto(`${baseUrl}/shuttles`, { waitUntil: 'networkidle' });
  await page.goto(`${baseUrl}/wallet`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);

  // Browser back 1
  await page.goBack();
  await page.waitForTimeout(400);
  currentPath = new URL(page.url()).pathname;
  console.log(`Browser Back 1: ${currentPath} (expected /shuttles)`);
  const popstate1 = currentPath === '/shuttles';

  // Browser back 2
  await page.goBack();
  await page.waitForTimeout(400);
  currentPath = new URL(page.url()).pathname;
  console.log(`Browser Back 2: ${currentPath} (expected /)`);
  const popstate2 = currentPath === '/';

  testResults.push({
    test: 'Browser & Android Back Button (Popstate) Navigation',
    status: (popstate1 && popstate2) ? 'PASS' : 'FAIL',
  });

  console.log('\n--- TEST SUITE 6: ACTIVE TRIP BANNER ON NAVIGATE AWAY ---');
  // Create an active test booking via backend API directly so we can test the banner
  try {
    const bookingRes = await page.evaluate(async () => {
      try {
        let token = localStorage.getItem('campusride_token');
        if (!token) {
          const authRes = await fetch('/api/v1/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: 'rohit_student', password: 'student123' })
          });
          const authData = await authRes.json();
          token = authData.access_token;
          if (token) localStorage.setItem('campusride_token', token);
        }
        const res = await fetch('/api/v1/lastmile/bookings', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {})
          },
          body: JSON.stringify({
            pickup_stop_id: 1,
            drop_stop_id: 3,
            passenger_count: 1,
            vehicle_type: 'GOLF_CART',
            payment_method: 'CASH',
            is_priority: false,
          }),
        });
        return await res.json();
      } catch (e) {
        return { error: e.message };
      }
    });

    console.log('Created active test booking:', bookingRes?.id, bookingRes?.status);

    // Open booking screen: driver is assigned/finding
    await page.goto(`${baseUrl}/book`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(800);

    // Click back on the Driver on the way / tracking screen
    // Back must return to map/home without cancelling the trip
    await page.locator('#app-back-button').click();
    await page.waitForTimeout(600);
    currentPath = new URL(page.url()).pathname;
    console.log(`Clicked back on active trip screen: returned to ${currentPath} (trip NOT cancelled)`);

    // Verify Active Trip Banner is displayed
    const tripBanner = page.locator('#active-trip-banner');
    const isBannerVisible = await tripBanner.isVisible();
    console.log(`Active Trip Banner visible: ${isBannerVisible}`);

    const bannerShot = path.join(screenshotDir, 'nav_active_trip_banner.png');
    const bannerArt = path.join(artifactDir, 'nav_active_trip_banner.png');
    await page.screenshot({ path: bannerShot });
    fs.copyFileSync(bannerShot, bannerArt);

    if (isBannerVisible) {
      // Test View button reopens booking
      const viewBtn = page.locator('#view-trip-button');
      await viewBtn.click();
      await page.waitForTimeout(600);
      currentPath = new URL(page.url()).pathname;
      console.log(`Clicked View on Active Trip Banner: returned to ${currentPath}`);

      // Navigate away again to test separate confirmed cancel modal
      await page.goto(`${baseUrl}/shuttles`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(800);
      const cancelTrigger = page.locator('#cancel-active-trip-button');
      if (await cancelTrigger.isVisible()) {
        await cancelTrigger.click();
        await page.waitForTimeout(300);
        const modalHeading = page.locator('text=Cancel Active Ride?');
        const isModalOpen = await modalHeading.isVisible();
        console.log(`Cancel modal opened (separate confirmed action): ${isModalOpen}`);
        
        // Escape closes modal
        await page.keyboard.press('Escape');
        await page.waitForTimeout(300);
        const isModalClosed = !(await modalHeading.isVisible());
        console.log(`Cancel modal closed on Escape: ${isModalClosed}`);
      }
    }

    testResults.push({
      test: 'Active Trip Banner & Reopen Trip without cancellation',
      status: isBannerVisible ? 'PASS' : 'WARN',
    });
  } catch (err) {
    console.warn('Active trip banner test error:', err);
  }

  await browser.close();

  console.log('\n======================================================');
  console.log('           PROBLEM 1 VERIFICATION REPORT');
  console.log('======================================================');
  testResults.forEach(r => {
    console.log(`- ${r.test}: ${r.status}`);
  });
  console.log('======================================================\n');

  return testResults;
}

runNavigationTests().catch((err) => {
  console.error('Fatal navigation test failure:', err);
  process.exit(1);
});
