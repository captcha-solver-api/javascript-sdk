/**
 * Friendly Captcha serialization, validation and Promise-chain solve() tests.
 * Imports the built SDK by package name, like the other task suites.
 */

import { jest } from '@jest/globals';
import { CaptchaClient, Tasks, ValidationError } from '@captcha-solver-api/javascript-sdk';

const target = { websiteURL: 'https://example.com', websiteKey: 'YOUR_WEBSITE_KEY' };
const proxy = { proxyType: 'http', proxyAddress: '1.2.3.4', proxyPort: 8080 };
const variants = [
  ['FriendlyCaptchaTaskProxyless', Tasks.FriendlyCaptchaTaskProxyless, target],
  ['FriendlyCaptchaTask', Tasks.FriendlyCaptchaTask, { ...target, ...proxy }]
];

describe.each(variants)('%s', (type, Task, params) => {
  test.each(['v1', 'v2'])('serializes version %s', (version) => {
    expect(new Task({ ...params, version }).toDict()).toEqual({ type, ...params, version });
  });

  test('omits unset optional fields so the API uses its defaults', () => {
    expect(new Task(params).toDict()).toEqual({ type, ...params });
    expect(new Task({
      ...params, version: null, moduleScript: undefined, nomoduleScript: null,
      proxyLogin: null, proxyPassword: undefined
    }).toDict()).toEqual({ type, ...params });
  });

  test.each([
    { moduleScript: 'https://cdn.example.com/widget.module.min.js' },
    { nomoduleScript: 'https://cdn.example.com/widget.min.js' },
    {
      moduleScript: 'https://cdn.example.com/widget.module.min.js',
      nomoduleScript: 'https://cdn.example.com/widget.min.js'
    }
  ])('preserves optional script URLs: %j', (scripts) => {
    expect(new Task({ ...params, ...scripts }).toDict()).toEqual({ type, ...params, ...scripts });
  });

  test.each(['websiteURL', 'websiteKey'])('requires %s', (field) => {
    expect(() => new Task({ ...params, [field]: ' ' })).toThrow(ValidationError);
    expect(() => new Task({ ...params, [field]: undefined })).toThrow(field);
  });

  test('requires task parameters', () => {
    expect(() => new Task()).toThrow(ValidationError);
  });

  test.each([1, 2, 4, 'v3', '', false])('rejects invalid version %j', (version) => {
    expect(() => new Task({ ...params, version })).toThrow(ValidationError);
  });

  test('only serializes supported task parameters', () => {
    expect(new Task({ ...params, userAgent: 'unsupported', cookies: 'unsupported' }).toDict())
      .toEqual({ type, ...params });
  });

  test.each(['v1', 'v2'])('solve returns the %s token in Promise-chain style', (version) => {
    const client = new CaptchaClient({ clientKey: 'test_key', pollingInterval: 10 });
    const task = new Task({ ...params, version });
    const solution = { token: version === 'v1' ? 'v1.token.example' : 'AQQA.v2.token.example' };
    const request = jest.spyOn(client, '_request')
      .mockResolvedValueOnce({ errorId: 0, taskId: 109 })
      .mockResolvedValueOnce({ errorId: 0, status: 'ready', solution });

    return client.solve(task).then((result) => {
      expect(result).toEqual(solution);
      expect(request).toHaveBeenNthCalledWith(1, '/createTask', {
        clientKey: 'test_key', task: { type, ...params, version }
      });
      expect(request).toHaveBeenNthCalledWith(2, '/getTaskResult', {
        clientKey: 'test_key', taskId: 109
      });
    });
  });
});

describe('FriendlyCaptchaTask proxy settings', () => {
  test.each(['http', 'socks4', 'socks5'])('preserves %s proxy and credentials', (proxyType) => {
    const params = {
      ...target, ...proxy, proxyType, proxyLogin: 'user', proxyPassword: 'pass'
    };
    expect(new Tasks.FriendlyCaptchaTask(params).toDict())
      .toEqual({ type: 'FriendlyCaptchaTask', ...params });
  });

  test.each(['proxyType', 'proxyAddress', 'proxyPort'])('requires %s', (field) => {
    expect(() => new Tasks.FriendlyCaptchaTask({ ...target, ...proxy, [field]: undefined }))
      .toThrow(field);
  });
});

describe.each(variants)('GenericTask validation for %s', (type, Task, params) => {
  test('accepts a valid Friendly Captcha payload', () => {
    expect(new Tasks.GenericTask({ type, ...params, version: 'v2' }).toDict())
      .toEqual({ type, ...params, version: 'v2' });
  });

  test('validates version and required fields', () => {
    expect(() => new Tasks.GenericTask({ type, ...params, version: 4 })).toThrow(ValidationError);
    expect(() => new Tasks.GenericTask({ type, ...params, websiteKey: undefined }))
      .toThrow('websiteKey');
  });
});
