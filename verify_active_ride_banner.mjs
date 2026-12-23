import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const ARTIFACT_DIR = 'C:/Users/Administrator/.gemini/antigravity-ide/brain/25a7625e-f428-4a31-946c-d8fb9591d1d9';
const DOCS_DIR = 'c:/LPU Golfcart/docs/screenshots';

async function main() {
  console.log('--- STARTING PLAYWRIGHT BANNER VERIFICATION ---');

  if (!fs.existsSync(DOCS_DIR)) {
    fs.mkdirSync(DOCS_DIR, { recursive: true });
  }

  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();

  // Step 1: Login as rohit_student to get token
  const authRes = await page.request.post('http://127.0.0.1:8000/api/v1/auth/login', {
    data: { username: 'rohit_student', password: 'student123' }
  });
  const { access_token } = await authRes.json();
  const authHeaders = { Authorization: `Bearer ${access_token}` };

  // Cancel any existing active bookings first
  const activeCheck = await page.request.get('http://127.0.0.1:8000/api/v1/bookings/active', { headers: authHeaders });
  const existingActive = await activeCheck.json();
  if (existingActive && existingActive.id) {
    console.log(`Cancelling existing active booking #${existingActive.id}...`);
    await page.request.post(`http://127.0.0.1:8000/api/v1/lastmile/bookings/${existingActive.id}/cancel`, {
      headers: authHeaders,
      data: { reason: 'Test setup clean' }
    });
  }

  // Step 2: Navigate to Home with NO active ride
  console.log('\n[TEST 1] Visiting Home with no active ride...');
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  const bannerCountNoRide = await page.locator('#active-trip-banner').count();
  console.log(`Active ride banner count (expected 0): ${bannerCountNoRide}`);
  if (bannerCountNoRide !== 0) {
    throw new Error('Banner should NOT be visible when user has no active ride!');
  }

  const screenshot1Path = path.join(DOCS_DIR, 'home_no_active_ride.png');
  await page.screenshot({ path: screenshot1Path, fullPage: false });
  console.log(`Saved screenshot 1: ${screenshot1Path}`);

  if (fs.existsSync(ARTIFACT_DIR)) {
    fs.copyFileSync(screenshot1Path, path.join(ARTIFACT_DIR, 'home_no_active_ride.png'));
  }

  // Step 3: Create an active booking
  console.log('\n[TEST 2] Creating an active booking for rohit_student...');
  const createRes = await page.request.post('http://127.0.0.1:8000/api/v1/lastmile/bookings', {
    headers: authHeaders,
    data: {
      pickup_stop_id: 1,
      drop_stop_id: 3,
      passenger_count: 1
    }
  });
  const createdBooking = await createRes.json();
  console.log(`Created booking #${createdBooking.id}, status: ${createdBooking.status}`);

  // Step 4: Refresh Home and verify banner appears
  console.log('Reloading Home page to verify banner appears...');
  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle' });
  await page.waitForSelector('#active-trip-banner', { timeout: 6000 });

  const bannerText = await page.locator('#active-trip-banner').textContent();
  console.log('Banner text:', bannerText?.replace(/\s+/g, ' ').trim());

  if (!bannerText?.includes('Driver on the way')) {
    throw new Error(`Expected banner to include 'Driver on the way', got: ${bannerText}`);
  }
  if (!bannerText?.includes('Demo ride')) {
    throw new Error(`Expected banner to include 'Demo ride', got: ${bannerText}`);
  }

  const screenshot2Path = path.join(DOCS_DIR, 'home_one_active_ride.png');
  await page.screenshot({ path: screenshot2Path, fullPage: false });
  console.log(`Saved screenshot 2: ${screenshot2Path}`);

  if (fs.existsSync(ARTIFACT_DIR)) {
    fs.copyFileSync(screenshot2Path, path.join(ARTIFACT_DIR, 'home_one_active_ride.png'));
  }

  // Step 5: Test Red X button opens confirm sheet
  console.log('\n[TEST 3] Testing Red X button opens confirm sheet...');
  await page.click('#cancel-active-trip-button');
  await page.waitForSelector('#confirm-cancel-ride-button', { timeout: 4000 });
  await page.waitForSelector('#keep-ride-button', { timeout: 4000 });
  console.log('Confirm sheet opened with "Keep ride" and "Cancel ride" buttons.');

  // Test "Keep ride" does not cancel
  console.log('Testing "Keep ride" button...');
  await page.click('#keep-ride-button');
  await page.waitForTimeout(500);
  const bannerStillThere = await page.locator('#active-trip-banner').count();
  console.log(`Banner count after Keep ride (expected 1): ${bannerStillThere}`);
  if (bannerStillThere !== 1) {
    throw new Error('Banner should still be visible after Keep ride!');
  }

  // Step 6: Test "Cancel ride" cancels and clears banner
  console.log('\n[TEST 4] Testing "Cancel ride" cancels and frees vehicle...');
  await page.click('#cancel-active-trip-button');
  await page.waitForSelector('#confirm-cancel-ride-button');
  await page.click('#confirm-cancel-ride-button');
  await page.waitForTimeout(1000);

  const bannerCountAfterCancel = await page.locator('#active-trip-banner').count();
  console.log(`Banner count after cancel (expected 0): ${bannerCountAfterCancel}`);
  if (bannerCountAfterCancel !== 0) {
    throw new Error('Banner should disappear after confirming cancel!');
  }

  // Step 7: Refresh page and verify banner NEVER reappears
  console.log('\n[TEST 5] Refreshing page to verify banner remains gone after refresh...');
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);

  const bannerCountAfterRefresh = await page.locator('#active-trip-banner').count();
  console.log(`Banner count after refresh (expected 0): ${bannerCountAfterRefresh}`);
  if (bannerCountAfterRefresh !== 0) {
    throw new Error('Banner should NOT reappear after refresh when ride was cancelled!');
  }

  console.log('\n=== ALL PLAYWRIGHT VERIFICATION TESTS PASSED SUCCESSFULLY! ===');
  await browser.close();
}

main().catch((err) => {
  console.error('VERIFICATION ERROR:', err);
  process.exit(1);
});
