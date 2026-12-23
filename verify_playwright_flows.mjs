import { chromium } from 'playwright';
import { execSync } from 'child_process';
import path from 'path';

const ARTIFACTS_DIR = 'C:/Users/Administrator/.gemini/antigravity-ide/brain/3a23f5ad-4056-4331-a4f7-a30e8dab02c4';

function resetBookingsAndWallet(walletPaise = 20000) {
  execSync(`python reset_db_helper.py reset ${walletPaise}`, { stdio: 'inherit' });
}

function completeLatestBooking() {
  execSync(`python reset_db_helper.py complete_latest`, { stdio: 'inherit' });
}

async function runTests() {
  console.log('--- STARTING PLAYWRIGHT VERIFICATION SUITE ---');
  await resetBookingsAndWallet(15000); // 150 INR

  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 850 } });
  const page = await context.newPage();

  // Listen to console errors
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      console.log('PAGE CONSOLE ERROR:', msg.text());
    }
  });

  // 1. Missing Destination Blocking & Subtitle
  console.log('\n[1/6] Testing Missing Destination Blocking...');
  await page.goto('http://127.0.0.1:5173/book', { waitUntil: 'networkidle' });
  await page.waitForSelector('#confirm-ride-button');

  // Verify initial subtitle has Main Gate to Block 32
  const initialSubtitle = await page.textContent('h2:has-text("Choose a ride") + div');
  console.log('Initial subtitle:', initialSubtitle?.trim());
  if (!initialSubtitle?.includes('Main Gate to Block 32')) {
    throw new Error(`Expected subtitle to include 'Main Gate to Block 32', got: ${initialSubtitle}`);
  }

  // Clear destination
  console.log('Clearing destination via #clear-destination-button...');
  await page.click('#clear-destination-button');
  await page.waitForTimeout(600);

  // Verify button is disabled with 'Choose a destination'
  const disabledBtnText = await page.textContent('#confirm-ride-button');
  const isBtnDisabled = await page.isDisabled('#confirm-ride-button');
  console.log('Confirm button text after clear:', disabledBtnText?.trim(), 'Disabled:', isBtnDisabled);
  if (!isBtnDisabled || !disabledBtnText?.includes('Choose a destination')) {
    throw new Error(`Confirm button should be disabled with 'Choose a destination'`);
  }

  // Re-select Block 32
  console.log('Opening search and re-selecting Block 32 stop...');
  await page.click('text=Choose a destination');
  await page.waitForTimeout(400);
  await page.click('button:has-text("Block 32")');
  await page.waitForTimeout(1000);

  const restoredBtnText = await page.textContent('#confirm-ride-button');
  const isBtnRestored = await page.isEnabled('#confirm-ride-button');
  console.log('Restored confirm button:', restoredBtnText?.trim(), 'Enabled:', isBtnRestored);
  if (!isBtnRestored) throw new Error('Confirm button should be enabled after selecting destination');

  // 2. Missing-keys Message
  console.log('\n[2/6] Testing Missing Keys Configuration State...');
  await page.route('**/api/v1/payments/config', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ configured: false, mode: 'test', is_test_key: false })
    });
  });

  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('#confirm-ride-button');

  const unconfiguredNotice = await page.locator('#unconfigured-payment-notice').first().isVisible();
  const upiButtonDisabled = await page.locator('aside button:has-text("UPI/Card")').isDisabled();
  console.log('Unconfigured notice visible:', unconfiguredNotice, 'UPI button disabled:', upiButtonDisabled);
  if (!unconfiguredNotice || !upiButtonDisabled) {
    throw new Error('Expected "Online payments are not configured" notice and disabled UPI/Card button');
  }

  await page.unroute('**/api/v1/payments/config');
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('#confirm-ride-button');

  // 3. Cash Booking Flow
  console.log('\n[3/6] Testing Cash Booking Flow...');
  await resetBookingsAndWallet(15000);
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector('#confirm-ride-button');

  // Select Golf Cart and Cash
  await page.click('aside div:has-text("Campus Golf Cart") >> nth=0');
  await page.click('aside button:has-text("Cash")');
  console.log('Clicking Confirm Golf Cart with Cash...');
  await page.click('#confirm-ride-button');

  // Wait for driver card or finding HUD
  await page.waitForSelector('text=Gurpreet Singh', { timeout: 10000 });
  console.log('Driver assigned card visible! Driver: Gurpreet Singh');

  const cashScreenshotPath = path.join(ARTIFACTS_DIR, 'cash_booking_success.png');
  await page.screenshot({ path: cashScreenshotPath, fullPage: false });
  console.log(`Saved screenshot: ${cashScreenshotPath}`);

  // 4. Wallet Booking Flow (Unfunded & Funded)
  console.log('\n[4/6] Testing Wallet Booking Flow (Unfunded & Funded)...');
  await resetBookingsAndWallet(0); // 0 balance
  await page.goto('http://127.0.0.1:5173/book', { waitUntil: 'networkidle' });
  await page.waitForSelector('#confirm-ride-button');

  // Select Wallet
  await page.click('aside button:has-text("Wallet")');
  await page.waitForTimeout(500);

  // Check inline warning
  const inlineWarning = await page.locator('aside >> text=Wallet balance ₹0.00, add money').isVisible();
  console.log('Inline insufficient wallet warning visible:', inlineWarning);

  // Click Confirm -> should fail with error banner
  await page.click('#confirm-ride-button');
  await page.waitForSelector('#error-retry-button', { timeout: 5000 });
  const errorText = await page.textContent('.bg-red-500\\/10');
  console.log('Booking error banner displayed:', errorText?.trim());
  if (!errorText?.includes('add money')) {
    throw new Error(`Expected error banner to mention adding money, got: ${errorText}`);
  }

  // Top up wallet via modal
  console.log('Opening Top Up modal and adding ₹100...');
  await page.click('aside button:has-text("Top up Wallet")');
  await page.waitForSelector('#submit-wallet-topup-button');
  await page.click('#submit-wallet-topup-button');
  await page.waitForTimeout(1000);

  // Confirm ride with funded wallet
  console.log('Confirming ride with funded wallet...');
  await page.click('#confirm-ride-button');
  await page.waitForSelector('text=Gurpreet Singh', { timeout: 10000 });
  console.log('Funded wallet booking succeeded and assigned to driver Gurpreet Singh!');

  // 5. UPI/Card Test Mode: failure@razorpay
  console.log('\n[5/6] Testing UPI/Card Declined State (failure@razorpay)...');
  await resetBookingsAndWallet(15000);
  await page.goto('http://127.0.0.1:5173/book', { waitUntil: 'networkidle' });
  await page.waitForSelector('#confirm-ride-button');

  // Select UPI/Card
  await page.click('aside button:has-text("UPI/Card")');
  await page.click('#confirm-ride-button');

  // Razorpay test modal opens
  await page.waitForSelector('#execute-test-payment-button');
  console.log('Test Gateway modal opened! Filling failure@razorpay...');
  await page.click('#fill-failure-upi');
  await page.click('#execute-test-payment-button');

  // Verify visible error state with Retry button
  await page.waitForSelector('#error-retry-button', { timeout: 6000 });
  const failureBannerText = await page.textContent('.bg-red-500\\/10');
  console.log('Failure error banner displayed:', failureBannerText?.trim());

  const failureScreenshotPath = path.join(ARTIFACTS_DIR, 'payment_failure_retry_state.png');
  await page.screenshot({ path: failureScreenshotPath, fullPage: false });
  console.log(`Saved screenshot: ${failureScreenshotPath}`);

  // 6. UPI/Card Test Mode: success@razorpay & Digital Receipt
  console.log('\n[6/6] Testing UPI/Card Success State (success@razorpay) & Digital Receipt...');
  console.log('Clicking Retry button...');
  await page.click('#error-retry-button');

  await page.waitForSelector('#execute-test-payment-button');
  console.log('Test Gateway modal reopened! Filling success@razorpay...');
  await page.click('#fill-success-upi');
  await page.click('#execute-test-payment-button');

  await page.waitForSelector('text=Gurpreet Singh', { timeout: 10000 });
  console.log('Test UPI payment succeeded and vehicle assigned!');

  // Open Digital Receipt from the driver card
  console.log('Opening Digital Receipt...');
  await page.click('#view-receipt-button');

  await page.waitForSelector('text=UniCart Official Receipt', { timeout: 5000 });
  console.log('Digital Receipt modal open!');

  const receiptScreenshotPath = path.join(ARTIFACTS_DIR, 'test_upi_payment_receipt.png');
  await page.screenshot({ path: receiptScreenshotPath, fullPage: false });
  console.log(`Saved screenshot: ${receiptScreenshotPath}`);

  await browser.close();
  console.log('\nALL 6 VERIFICATION TEST SUITES PASSED PERFECTLY!');
}

runTests().catch((err) => {
  console.error('\nTEST SUITE FAILED:', err);
  process.exit(1);
});
