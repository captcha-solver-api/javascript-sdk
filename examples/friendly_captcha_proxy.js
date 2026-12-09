import 'dotenv/config';
import { CaptchaClient, Tasks } from '@captcha-solver-api/javascript-sdk';

/**
 * Solve Friendly Captcha v1 or v2 through a customer proxy.
 * It creates Tasks.FriendlyCaptchaTask from the shown parameters, submits it with
 * CaptchaClient.solve(), and prints the relevant returned value. Applying that value to a
 * target page is site-specific. Replace all target-specific placeholders before running.
 *
 * How it works:
 * STEP-01 - Configure the SDK client.
 * STEP-02 - Create the CAPTCHA task from the required parameters or local assets.
 * STEP-03 - Submit the task and wait for CaptchaClient.solve() to return the solution.
 * STEP-04 - Print the relevant solution value or report an error.
 */


// STEP-01: Configure the SDK client with the API key.
const client = new CaptchaClient({ clientKey: process.env.CAPTCHA_API_KEY || 'YOUR_API_KEY' });

// Block the widget script before loading the target page:
// https://captcha-solver.com/en/docs/token-usage#friendly-captcha
// STEP-02: Match version to the widget. Omit it for v1.
// Set moduleScript / nomoduleScript only for non-default widget script URLs.
const task = new Tasks.FriendlyCaptchaTask({
  websiteURL: 'https://example.com/register',
  websiteKey: 'YOUR_WEBSITE_KEY',
  // moduleScript: 'https://cdn.example.com/widget.module.min.js',
  // nomoduleScript: 'https://cdn.example.com/widget.min.js',
  version: 'v2',
  proxyType: 'http',
  proxyAddress: '1.2.3.4',
  proxyPort: 8080
});


// STEP-03: Submit the task; solve() handles task creation and polling.
client.solve(task)
  .then((solution) => {
    // STEP-04: Print only the useful field returned for this CAPTCHA type.
    console.log(solution.token);
  })
  .catch((error) => {
    // Report SDK or transport failures without hiding the rejected Promise.
    console.error(error);
  });
