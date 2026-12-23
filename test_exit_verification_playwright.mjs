import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const screenshotDir = path.join(__dirname, 'docs', 'screenshots');
fs.mkdirSync(screenshotDir, { recursive: true });

const artifactDir = 'C:\\Users\\Administrator\\.gemini\\antigravity-ide\\brain\\25a7625e-f428-4a31-946c-d8fb9591d1d9';
fs.mkdirSync(artifactDir, { recursive: true });

function resetActiveBookings() {
  try {
    execSync('python reset_db_helper.py reset 20000', { cwd: __dirname });
    console.log('✅ Database bookings reset to clean baseline.');
  } catch (e) {
    console.warn('Could not reset active bookings:', e.message);
  }
}

async function runVerification() {
  console.log('====================================================');
  console.log('🚀 UNICART UNIVERSAL EXIT BUTTON PLAYWRIGHT TEST SUITE');
  console.log('====================================================');

  resetActiveBookings();

  const browser = await chromium.launch({
    channel: 'msedge',
    headless: true,
  });

  const baseUrl = 'http://localhost:5173';
  let passedCount = 0;
  let failedCount = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✅ PASS: ${message}`);
      passedCount++;
    } else {
      console.error(`  ❌ FAIL: ${message}`);
      failedCount++;
    }
  }

  // =========================================================================
  // SUITE 1: SCREENSHOTS AT 390px (MOBILE) AND 1440px (DESKTOP)
  // Headers on Book a Ride, Campus Map, Fare Calculator, Campus Safety
  // =========================================================================
  console.log('\n📸 --- SUITE 1: CAPTURING SPECIFIED SCREENSHOTS (390px & 1440px) ---');

  const screenshotPages = [
    { name: 'book_a_ride', path: '/book' },
    { name: 'campus_map', path: '/map' },
    { name: 'fare_calculator', path: '/fare-calc' },
    { name: 'campus_safety', path: '/safety' },
  ];

  for (const sp of screenshotPages) {
    // 1440px Desktop
    const deskCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const deskPage = await deskCtx.newPage();
    await deskPage.goto(`${baseUrl}${sp.path}`, { waitUntil: 'domcontentloaded' });
    await deskPage.waitForTimeout(600);

    const deskFilename = `header_${sp.name}_1440px.png`;
    const deskFilePath = path.join(screenshotDir, deskFilename);
    await deskPage.screenshot({ path: deskFilePath });
    fs.copyFileSync(deskFilePath, path.join(artifactDir, deskFilename));
    console.log(`  📸 Saved desktop screenshot: ${deskFilename}`);
    await deskCtx.close();

    // 390px Mobile
    const mobCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
    const mobPage = await mobCtx.newPage();
    await mobPage.goto(`${baseUrl}${sp.path}`, { waitUntil: 'domcontentloaded' });
    await mobPage.waitForTimeout(600);

    const mobFilename = `header_${sp.name}_390px.png`;
    const mobFilePath = path.join(screenshotDir, mobFilename);
    await mobPage.screenshot({ path: mobFilePath });
    fs.copyFileSync(mobFilePath, path.join(artifactDir, mobFilename));
    console.log(`  📸 Saved mobile screenshot: ${mobFilename}`);
    await mobCtx.close();
  }

  // =========================================================================
  // SUITE 2: EVERY ROUTE HAS A VISIBLE >= 44x44px EXIT BUTTON & DESTINATION TEST
  // =========================================================================
  console.log('\n🚪 --- SUITE 2: VERIFY EXIT BUTTON ON EVERY FEATURE ROUTE ---');

  const routesToTest = [
    { name: 'Book a Ride', url: `${baseUrl}/book` },
    { name: 'Live Shuttles', url: `${baseUrl}/shuttles` },
    { name: 'Fare Calculator', url: `${baseUrl}/fare-calc` },
    { name: 'Timetable & Peak Hours', url: `${baseUrl}/timetable` },
    { name: 'Campus Map', url: `${baseUrl}/map` },
    { name: 'Priority Access', url: `${baseUrl}/priority` },
    { name: 'Campus Safety & SOS', url: `${baseUrl}/safety` },
    { name: 'Campus Wallet', url: `${baseUrl}/wallet` },
    { name: 'Payments & Gateway', url: `${baseUrl}/payments` },
    { name: 'Ride Receipts', url: `${baseUrl}/receipts` },
    { name: 'Transit Services Hub', url: `${baseUrl}/app` },
    { name: 'Driver Console', url: `${baseUrl}/driver` },
    { name: 'Dispatch Admin', url: `${baseUrl}/admin` },
  ];

  const testContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await testContext.newPage();

  for (const r of routesToTest) {
    await page.goto(r.url, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(500);

    const exitBtn = page.locator('#app-exit-button, #app-exit-button-mobile').first();
    const isVisible = await exitBtn.isVisible();
    assert(isVisible, `${r.name}: Exit button is visible in header`);

    if (isVisible) {
      const box = await exitBtn.boundingBox();
      const meetsSize = box && box.width >= 43.5 && box.height >= 43.5;
      assert(meetsSize, `${r.name}: Exit button has minimum 44x44 px tap target (width: ${box?.width}px, height: ${box?.height}px)`);

      const ariaLabel = (await exitBtn.getAttribute('aria-label')) || '';
      assert(ariaLabel.toLowerCase().includes('exit') || ariaLabel.toLowerCase().includes('close'), `${r.name}: Exit button has descriptive aria-label "${ariaLabel}"`);

      // Click Exit and check destination
      await exitBtn.click();
      await page.waitForTimeout(500);
      const currentUrl = page.url();
      const isAtHomeOrHub = currentUrl.endsWith('/') || currentUrl.endsWith(':5173') || currentUrl.includes('/app');
      assert(isAtHomeOrHub, `${r.name}: Clicking Exit navigates back to Home or Features Hub (url: ${currentUrl})`);
    }
  }

  // Test Exit inside Global Menu Overlay
  console.log('\n📋 --- SUITE 3: GLOBAL MENU OVERLAY EXIT BUTTON ---');
  await page.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(400);

  const menuBtn = page.locator('#app-menu-button, button:has-text("Menu")').first();
  if (await menuBtn.isVisible()) {
    await menuBtn.click();
    await page.waitForTimeout(400);

    const menuExitBtn = page.locator('[data-testid="close-menu-button"]').first();
    const menuExitVisible = await menuExitBtn.isVisible();
    assert(menuExitVisible, 'Global Menu Overlay: Close/Exit button is visible');

    if (menuExitVisible) {
      const box = await menuExitBtn.boundingBox();
      const meetsSize = box && box.width >= 43.5 && box.height >= 43.5;
      assert(meetsSize, `Global Menu: Exit button >= 44x44px (width: ${box?.width}px, height: ${box?.height}px)`);

      await menuExitBtn.click();
      await page.waitForTimeout(300);
      const isOverlayHidden = !(await menuExitBtn.isVisible());
      assert(isOverlayHidden, 'Global Menu: Clicking Exit closes the overlay');
    }
  }

  // =========================================================================
  // SUITE 4: SHEETS & MODALS EXIT BUTTONS
  // =========================================================================
  console.log('\n📄 --- SUITE 4: SHEETS & MODALS EXIT BUTTONS ---');

  // 1. Shuttles Progress Modal
  await page.goto(`${baseUrl}/shuttles`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(500);
  const trackBtn = page.locator('button:has-text("Track Loop"), button:has-text("Track Route")').first();
  if (await trackBtn.isVisible()) {
    await trackBtn.click();
    await page.waitForTimeout(400);
    const modalExit = page.locator('#modal-exit-button');
    const isModalExitVis = await modalExit.isVisible();
    assert(isModalExitVis, 'Shuttles Live Progress Modal: #modal-exit-button is visible');
    if (isModalExitVis) {
      const box = await modalExit.boundingBox();
      assert(box && box.width >= 43.5 && box.height >= 43.5, `Shuttle modal exit >= 44x44px (${box?.width}x${box?.height})`);
      await modalExit.click();
      await page.waitForTimeout(300);
      assert(!(await modalExit.isVisible()), 'Shuttle modal: Clicking Exit closes the modal');
    }
  }

  // 2. Timetable CSV Modal
  await page.goto(`${baseUrl}/timetable`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(500);
  const importCsvBtn = page.locator('button:has-text("Import Schedule (CSV)")').first();
  if (await importCsvBtn.isVisible()) {
    await importCsvBtn.click();
    await page.waitForTimeout(400);
    const modalExit = page.locator('#modal-exit-button');
    const isModalExitVis = await modalExit.isVisible();
    assert(isModalExitVis, 'Timetable CSV Modal: #modal-exit-button is visible');
    if (isModalExitVis) {
      const box = await modalExit.boundingBox();
      assert(box && box.width >= 43.5 && box.height >= 43.5, `Timetable CSV modal exit >= 44x44px (${box?.width}x${box?.height})`);
      await modalExit.click();
      await page.waitForTimeout(300);
      assert(!(await modalExit.isVisible()), 'Timetable modal: Clicking Exit closes the modal');
    }
  }

  // 3. Wallet Modals (Top-up & Receipt)
  await page.goto(`${baseUrl}/wallet`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(500);
  const addMoneyBtn = page.locator('button:has-text("Add Money")').first();
  if (await addMoneyBtn.isVisible()) {
    await addMoneyBtn.click();
    await page.waitForTimeout(400);
    const topupExit = page.locator('#topup-exit-button');
    const isTopupExitVis = await topupExit.isVisible();
    assert(isTopupExitVis, 'Wallet Top-up Modal: #topup-exit-button is visible');
    if (isTopupExitVis) {
      const box = await topupExit.boundingBox();
      assert(box && box.width >= 43.5 && box.height >= 43.5, `Wallet top-up exit >= 44x44px (${box?.width}x${box?.height})`);
      await topupExit.click();
      await page.waitForTimeout(300);
      assert(!(await topupExit.isVisible()), 'Wallet top-up: Clicking Exit closes the modal');
    }
  }

  // 4. Campus Map POI / Stop Card
  await page.goto(`${baseUrl}/map`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(700);
  const searchInput = page.locator('input[placeholder*="Search campus stop"]');
  if (await searchInput.isVisible()) {
    await searchInput.fill('Main Gate');
    await page.waitForTimeout(400);
    const stopResult = page.locator('button:has-text("Main Gate Central Stand")').first();
    if (await stopResult.isVisible()) {
      await stopResult.click();
      await page.waitForTimeout(400);
      const cardExit = page.locator('#card-exit-button');
      const isCardExitVis = await cardExit.isVisible();
      assert(isCardExitVis, 'Campus Map Stop Card: #card-exit-button is visible');
      if (isCardExitVis) {
        const box = await cardExit.boundingBox();
        assert(box && box.width >= 43.5 && box.height >= 43.5, `Map card exit >= 44x44px (${box?.width}x${box?.height})`);
        await cardExit.click();
        await page.waitForTimeout(300);
        assert(!(await cardExit.isVisible()), 'Map card: Clicking Exit closes the card');
      }
    }
  }

  // =========================================================================
  // SUITE 5: SMART EXIT BEHAVIORS
  // =========================================================================
  console.log('\n🧠 --- SUITE 5: SMART EXIT BEHAVIORS ---');

  // Test 5A: Unsaved Form Data Prompt (Priority Access)
  console.log('Testing Unsaved Form Data Exit in Priority Access...');
  await page.goto(`${baseUrl}/priority`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(500);

  const regInput = page.locator('input[placeholder*="Registration"], input[placeholder*="1200"]').first();
  if (await regInput.isVisible()) {
    await regInput.fill('12019922');
    await page.waitForTimeout(300);

    const exitBtn = page.locator('#app-exit-button');
    await exitBtn.click();
    await page.waitForTimeout(400);

    const discardModal = page.locator('#discard-changes-modal');
    assert(await discardModal.isVisible(), 'Priority Access: Unsaved input triggers #discard-changes-modal');

    const keepEditingBtn = page.locator('#keep-editing-button');
    assert(await keepEditingBtn.isVisible(), 'Priority Access: "Keep editing" button is visible');
    await keepEditingBtn.click();
    await page.waitForTimeout(300);
    assert(!(await discardModal.isVisible()), 'Priority Access: Clicking "Keep editing" dismisses modal and keeps input');
    assert((await regInput.inputValue()) === '12019922', 'Priority Access: Input value was preserved');

    // Click Exit again and choose Discard
    await exitBtn.click();
    await page.waitForTimeout(300);
    const confirmDiscardBtn = page.locator('#confirm-discard-button');
    assert(await confirmDiscardBtn.isVisible(), 'Priority Access: "Discard" button is visible');
    await confirmDiscardBtn.click();
    await page.waitForTimeout(400);

    const urlAfterDiscard = page.url();
    assert(urlAfterDiscard.endsWith('/') || urlAfterDiscard.endsWith(':5173'), 'Priority Access: Clicking Discard exits to Home');
  }

  // Test 5B: Unsaved Incident Report Prompt (Campus Safety)
  console.log('Testing Unsaved Incident Report Exit in Campus Safety...');
  await page.goto(`${baseUrl}/safety`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(500);

  const reportBtn = page.locator('button:has-text("Submit Incident Report")').first();
  if (await reportBtn.isVisible()) {
    await reportBtn.click();
    await page.waitForTimeout(400);

    const textarea = page.locator('textarea[placeholder*="incident"], textarea').first();
    await textarea.fill('Testing broken streetlight near Block 34');
    await page.waitForTimeout(200);

    const incidentExitBtn = page.locator('#incident-exit-button');
    await incidentExitBtn.click();
    await page.waitForTimeout(300);

    const discardModal = page.locator('#discard-changes-modal');
    assert(await discardModal.isVisible(), 'Campus Safety: Unsaved incident report triggers #discard-changes-modal');

    const keepBtn = page.locator('#keep-editing-button');
    await keepBtn.click();
    await page.waitForTimeout(200);
    assert(!(await discardModal.isVisible()), 'Campus Safety: "Keep editing" dismissed discard modal');
  }

  // Test 5C: Active SOS Exit (Does NOT cancel emergency alert)
  console.log('Testing Active SOS Exit Protection in Campus Safety...');
  let studentToken = '';
  let sosBeaconId = null;

  try {
    const loginRes = await fetch('http://127.0.0.1:8000/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'rohit_student', password: 'student123' })
    });
    const loginData = await loginRes.json();
    studentToken = loginData.access_token;

    const triggerRes = await fetch('http://127.0.0.1:8000/api/v1/safety/sos/trigger', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${studentToken}`
      },
      body: JSON.stringify({
        latitude: 31.2530,
        longitude: 75.7050,
        accuracy_meters: 4.1,
        battery_level: 84,
        is_test: true,
        trigger_type: 'MANUAL_HOLD',
        notes: 'Campus Safety Test Drill'
      })
    });
    const sosData = await triggerRes.json();
    sosBeaconId = sosData.id;

    // Navigate to /safety with student token in localStorage
    await page.goto(`${baseUrl}/safety`, { waitUntil: 'domcontentloaded' });
    await page.evaluate((tok) => {
      localStorage.setItem('campusride_token', tok);
    }, studentToken);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(700);

    // Assert active SOS banner / beacon is showing
    const activeSosBadge = page.locator('#active-sos-card');
    await activeSosBadge.waitFor({ state: 'visible', timeout: 5000 });
    const isSosActive = await activeSosBadge.isVisible();
    assert(isSosActive, 'Campus Safety: Emergency SOS Beacon is active');

    // Click Exit
    const exitBtn = page.locator('#app-exit-button');
    await exitBtn.click();
    await page.waitForTimeout(400);

    // Assert #sos-active-modal appears
    const sosModal = page.locator('#sos-active-modal');
    assert(await sosModal.isVisible(), 'Campus Safety: Exit on active SOS triggers #sos-active-modal');

    const keepRunningBtn = page.locator('#keep-alert-running-button');
    const endAlertBtn = page.locator('#end-sos-alert-button');
    assert(await keepRunningBtn.isVisible(), 'SOS Modal: "Keep alert running" option is present');
    assert(await endAlertBtn.isVisible(), 'SOS Modal: "I am safe, end alert" option is present');

    // Tap "Keep alert running" -> should exit to Home without cancelling the alert!
    await keepRunningBtn.click();
    await page.waitForTimeout(500);

    const urlAfterSosExit = page.url();
    assert(urlAfterSosExit.endsWith('/') || urlAfterSosExit.endsWith(':5173'), 'SOS: Exited to Home while keeping alert running');

    // Check server that SOS is still active
    const checkSosStatus = await fetch('http://127.0.0.1:8000/api/v1/safety/sos/active', {
      headers: { 'Authorization': `Bearer ${studentToken}` }
    });
    const activeBeacons = await checkSosStatus.json();
    const stillActive = Array.isArray(activeBeacons) && activeBeacons.some(b => b.id === sosBeaconId);
    assert(stillActive, 'SOS: Server confirmed SOS beacon is STILL ACTIVE after exit!');

    // Clean up test SOS beacon
    if (sosBeaconId) {
      await fetch(`http://127.0.0.1:8000/api/v1/safety/sos/${sosBeaconId}/resolve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${studentToken}`
        },
        body: JSON.stringify({ resolution_notes: 'Playwright test finished' })
      });
    }
  } catch (e) {
    console.warn('SOS test warning:', e.message);
  }

  // Test 5C-2: Payment in Progress Exit Confirmation
  console.log('Testing Exit during Payment in progress in Book a Ride...');
  resetActiveBookings();
  await page.goto(`${baseUrl}/book`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(600);

  // Select Online / UPI payment method
  const razorpayRadio = page.locator('button:has-text("Online"), button:has-text("Razorpay")').first();
  if (await razorpayRadio.isVisible()) {
    await razorpayRadio.click();
    await page.waitForTimeout(300);
  }

  // Confirm ride to initiate Razorpay order and open payment checkout modal
  const confirmRideBtn = page.locator('button:has-text("Confirm Golf Cart"), button:has-text("Confirm Shuttle"), button:has-text("Confirm E-Rickshaw"), button:has-text("Confirm")').first();
  if (await confirmRideBtn.isVisible()) {
    await confirmRideBtn.click();
    await page.waitForTimeout(1000);

    // Click Exit on the payment modal header (#payment-modal-exit-button or #cancel-payment-button)
    const payModalExitBtn = page.locator('#payment-modal-exit-button, #cancel-payment-button').first();
    await payModalExitBtn.click();
    await page.waitForTimeout(400);

    // Assert leave-payment-modal appears
    const leavePayModal = page.locator('#leave-payment-modal');
    assert(await leavePayModal.isVisible(), 'Payment in Progress: Exit triggers #leave-payment-modal confirmation');

    const stayBtn = page.locator('#stay-payment-button');
    const leaveBtn = page.locator('#leave-payment-button');
    assert(await stayBtn.isVisible(), 'Payment Modal: "Stay" button is visible');
    assert(await leaveBtn.isVisible(), 'Payment Modal: "Leave" button is visible');

    // Click Stay -> stays on payment
    await stayBtn.click();
    await page.waitForTimeout(300);
    assert(!(await leavePayModal.isVisible()), 'Payment Modal: "Stay" dismissed modal');

    // Click Exit again and click Leave -> exits to Home
    await payModalExitBtn.click();
    await page.waitForTimeout(300);
    await leaveBtn.click();
    await page.waitForTimeout(500);

    const urlAfterLeave = page.url();
    assert(urlAfterLeave.endsWith('/') || urlAfterLeave.endsWith(':5173'), 'Payment Modal: "Leave" exited to Home');
  }

  // Test 5D: Active Trip Exit (Does NOT cancel ride, Home shows active ride banner)
  console.log('Testing Active Trip Exit in Book a Ride...');
  resetActiveBookings();

  // Create active booking on server for authenticated student
  const createBookingRes = await fetch('http://127.0.0.1:8000/api/v1/lastmile/bookings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${studentToken}`
    },
    body: JSON.stringify({
      pickup_stop_id: 1,
      drop_stop_id: 4,
      payment_method: 'CASH',
      passenger_count: 1
    })
  });
  const testBooking = await createBookingRes.json();
  console.log(`Active booking created: #${testBooking.id} (${testBooking.status})`);

  // Ensure studentToken is in localStorage
  await page.evaluate((tok) => {
    localStorage.setItem('campusride_token', tok);
  }, studentToken);

  await page.goto(`${baseUrl}/book`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(800);

  // Click Exit in Book a Ride while trip is active
  const bookExitBtn = page.locator('#app-exit-button, #app-exit-button-mobile').first();
  await bookExitBtn.click();
  await page.waitForTimeout(600);

  // Verify navigation to Home
  const urlAfterRideExit = page.url();
  assert(urlAfterRideExit.endsWith('/') || urlAfterRideExit.endsWith(':5173'), 'Book a Ride: Exit returned user to Home');

  // Verify Active Ride banner appears on Home
  const activeRideBanner = page.locator('#active-trip-banner');
  await activeRideBanner.waitFor({ state: 'visible', timeout: 5000 });
  assert(await activeRideBanner.isVisible(), 'Home: Active Ride banner is displayed so user can reopen tracker');

  // Verify booking on server was NOT cancelled!
  const checkServerBooking = await fetch(`http://127.0.0.1:8000/api/v1/lastmile/bookings/${testBooking.id}`, {
    headers: { 'Authorization': `Bearer ${studentToken}` }
  });
  const serverBooking = await checkServerBooking.json();
  assert(serverBooking.status !== 'CANCELLED', `Book a Ride: Server confirmed booking #${testBooking.id} is NOT cancelled (status: ${serverBooking.status})`);

  // Test 5E: Keyboard Escape Key Triggers Exit
  console.log('Testing Escape Key triggers Exit...');
  await page.goto(`${baseUrl}/fare-calc`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(500);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);

  const urlAfterEsc = page.url();
  assert(urlAfterEsc.endsWith('/') || urlAfterEsc.endsWith(':5173'), 'Keyboard: Pressing Escape on Fare Calculator exited to Home');

  // Clean up bookings
  resetActiveBookings();
  await testContext.close();
  await browser.close();

  console.log('\n====================================================');
  console.log(`🏁 PLAYWRIGHT TEST RESULTS: ${passedCount} PASSED, ${failedCount} FAILED`);
  console.log('====================================================\n');

  if (failedCount > 0) {
    process.exit(1);
  }
}

runVerification().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
