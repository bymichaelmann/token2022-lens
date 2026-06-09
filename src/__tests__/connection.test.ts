import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { safeFetch } from '../utils/connection';

describe('safeFetch', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('should return result on first attempt (success)', async () => {
    const fetcher = vi.fn().mockResolvedValue('success');
    const result = await safeFetch(fetcher, 3, 1000);
    expect(result).toBe('success');
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('should retry on HTTP 429 rate-limit and eventually succeed', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const fetcher = vi
      .fn()
      .mockRejectedValueOnce(new Error('429 Too Many Requests'))
      .mockRejectedValueOnce(new Error('too many requests'))
      .mockResolvedValue('retry-success');

    const promise = safeFetch(fetcher, 3, 100);

    await vi.advanceTimersByTimeAsync(100);
    await vi.advanceTimersByTimeAsync(200);

    const result = await promise;
    expect(result).toBe('retry-success');
    expect(fetcher).toHaveBeenCalledTimes(3);
    expect(consoleSpy).toHaveBeenCalledTimes(2);
    expect(consoleSpy).toHaveBeenCalledWith(
      expect.stringContaining('Rate limited'),
    );
  });

  it('should retry on timeout error and eventually succeed', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const fetcher = vi
      .fn()
      .mockRejectedValueOnce(new Error('timeout'))
      .mockRejectedValueOnce(new Error('ETIMEDOUT'))
      .mockResolvedValue('timeout-success');

    const promise = safeFetch(fetcher, 3, 100);

    await vi.advanceTimersByTimeAsync(100);
    await vi.advanceTimersByTimeAsync(200);

    const result = await promise;
    expect(result).toBe('timeout-success');
    expect(fetcher).toHaveBeenCalledTimes(3);
  });

  it('should throw after exhausting rate-limit retries', async () => {
    // Use real timers with very small delays — no fake timers to avoid unhandled rejection tracking
    vi.useRealTimers();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const error429 = new Error('429 rate limit');
    const fetcher = vi.fn().mockRejectedValue(error429);

    await expect(
      safeFetch(fetcher, 3, 1),  // 1ms delays — very fast
    ).rejects.toThrow('429 rate limit');

    expect(fetcher).toHaveBeenCalledTimes(3);
  });

  it('should throw after exhausting timeout retries', async () => {
    vi.useRealTimers();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const timeoutError = new Error('timeout');
    (timeoutError as any).code = 'ETIMEDOUT';
    const fetcher = vi.fn().mockRejectedValue(timeoutError);

    await expect(
      safeFetch(fetcher, 2, 1),
    ).rejects.toThrow('timeout');

    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('should throw immediately on non-retryable error (no retry)', async () => {
    const fetcher = vi.fn().mockRejectedValue(new Error('some generic error'));
    await expect(safeFetch(fetcher, 3, 1000)).rejects.toThrow(
      'some generic error',
    );
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('should retry on rate-limit via error.status === 429', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const statusError = new Error('Rate limited');
    (statusError as any).status = 429;
    const fetcher = vi
      .fn()
      .mockRejectedValueOnce(statusError)
      .mockResolvedValue('ok');

    const promise = safeFetch(fetcher, 2, 100);
    await vi.advanceTimersByTimeAsync(100);

    await expect(promise).resolves.toBe('ok');
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('should retry on ECONNRESET timeout', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const connResetError = new Error('socket hang up');
    (connResetError as any).code = 'ECONNRESET';
    const fetcher = vi
      .fn()
      .mockRejectedValueOnce(connResetError)
      .mockResolvedValue('recovered');

    const promise = safeFetch(fetcher, 2, 100);
    await vi.advanceTimersByTimeAsync(100);

    await expect(promise).resolves.toBe('recovered');
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('should not retry non-retryable errors', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const err = new Error('some error');
    const fetcher = vi.fn().mockRejectedValue(err);
    await expect(safeFetch(fetcher, 3, 100)).rejects.toThrow('some error');
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
