/**
 * Async solve() tests for Friendly Captcha v1/v2, with and without a proxy.
 * Serialization is covered in tests/unit/sync/friendly_captcha.test.js.
 */

import { jest } from '@jest/globals';
import { CaptchaClient, Tasks } from '@captcha-solver-api/javascript-sdk';

const target = { websiteURL: 'https://example.com', websiteKey: 'YOUR_WEBSITE_KEY' };
const variants = [
  ['FriendlyCaptchaTaskProxyless', Tasks.FriendlyCaptchaTaskProxyless, target],
  ['FriendlyCaptchaTask', Tasks.FriendlyCaptchaTask, {
    ...target, proxyType: 'http', proxyAddress: '1.2.3.4', proxyPort: 8080
  }]
];

describe.each(variants)('%s', (type, Task, params) => {
  test.each(['v1', 'v2'])('solve returns the %s token with async/await', async (version) => {
    const client = new CaptchaClient({ clientKey: 'test_key', pollingInterval: 10 });
    const task = new Task({ ...params, version });
    const solution = { token: version === 'v1' ? 'v1.token.example' : 'AQQA.v2.token.example' };
    jest.spyOn(client, '_request')
      .mockResolvedValueOnce({ errorId: 0, taskId: 109 })
      .mockResolvedValueOnce({ errorId: 0, status: 'ready', solution });

    const result = await client.solve(task);

    expect(result).toEqual(solution);
  });
});
