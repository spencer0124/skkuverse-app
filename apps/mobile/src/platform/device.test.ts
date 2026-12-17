import { describe, expect, it, vi } from 'vitest';

const phone = vi.hoisted(() => ({ requireOptionalNativeModule: vi.fn((): unknown => null) }));
vi.mock('expo', () => ({ requireOptionalNativeModule: phone.requireOptionalNativeModule }));

const { readTotalMemory } = await import('./device');

describe('readTotalMemory', () => {
  it('reads the physical memory the device module reports, in bytes', () => {
    phone.requireOptionalNativeModule.mockReturnValue({ totalMemory: 5_905_580_032 });

    expect(readTotalMemory()).toBe(5_905_580_032);
  });

  it('reads null on a binary built before the device module was linked', () => {
    phone.requireOptionalNativeModule.mockReturnValue(null);

    expect(readTotalMemory()).toBeNull();
  });

  it('reads null when the module reports no number', () => {
    phone.requireOptionalNativeModule.mockReturnValue({});

    expect(readTotalMemory()).toBeNull();
  });
});
