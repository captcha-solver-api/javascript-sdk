/**
 * Integration: solve a real Friendly Captcha v1 or v2 task.
 *
 * SPENDS REAL BALANCE on every run.
 * Set FRIENDLY_CAPTCHA_URL and FRIENDLY_CAPTCHA_SITE_KEY, or the suite skips.
 * FRIENDLY_CAPTCHA_VERSION defaults to v1; script URLs are optional.
 */

import { Tasks } from '@captcha-solver-api/javascript-sdk';
import { describeTarget, createClient } from './helpers.js';

describeTarget('Friendly Captcha against the real API', ['FRIENDLY_CAPTCHA_URL', 'FRIENDLY_CAPTCHA_SITE_KEY'], (env) => {
  test('solve returns a token', async () => {
    const task = new Tasks.FriendlyCaptchaTaskProxyless({
      websiteURL: env.FRIENDLY_CAPTCHA_URL,
      websiteKey: env.FRIENDLY_CAPTCHA_SITE_KEY,
      version: process.env.FRIENDLY_CAPTCHA_VERSION || null,
      moduleScript: process.env.FRIENDLY_CAPTCHA_MODULE_SCRIPT || null,
      nomoduleScript: process.env.FRIENDLY_CAPTCHA_NOMODULE_SCRIPT || null
    });

    const solution = await createClient({ timeout: 300000 }).solve(task);

    expect(typeof solution.token).toBe('string');
    expect(solution.token.length).toBeGreaterThan(0);
  }, 370000);
});
