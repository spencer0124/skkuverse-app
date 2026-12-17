import { describe, expect, test } from 'vitest';
import { LAUNCH_GATES, createLaunchGates, gateMs, pendingGates } from './launch-gates.rules';

function clock(start = 1_000) {
  let at = start;
  return {
    now: () => at,
    advance: (ms: number) => {
      at += ms;
    },
  };
}

describe('createLaunchGates: what the launch has waited on so far', () => {
  test('a gate that has started and ended reports how long it ran', () => {
    // Arrange
    const t = clock();
    const gates = createLaunchGates(t.now);

    // Act
    gates.start('ota_check');
    t.advance(700);
    gates.end('ota_check');
    t.advance(5_000);

    // Assert
    expect(gateMs(gates.spans(), t.now())).toEqual({ ota_check_ms: 700 });
  });

  test('a gate that has started and not ended is measured to now', () => {
    // Arrange
    const t = clock();
    const gates = createLaunchGates(t.now);

    // Act
    gates.start('app_config');
    t.advance(2_500);

    // Assert
    expect(gateMs(gates.spans(), t.now())).toEqual({ app_config_ms: 2_500 });
  });

  test('a gate that never started reports nothing', () => {
    // Arrange
    const gates = createLaunchGates(clock().now);

    // Act
    const ms = gateMs(gates.spans(), 9_000);

    // Assert
    expect(ms).toEqual({});
  });

  test('a gate ended without a start reports nothing', () => {
    // Arrange
    const gates = createLaunchGates(clock().now);

    // Act
    gates.end('init');

    // Assert
    expect(gateMs(gates.spans(), 9_000)).toEqual({});
    expect(pendingGates(gates.spans())).toContain('init');
  });

  test('the first start and the first end win', () => {
    // Arrange
    const t = clock();
    const gates = createLaunchGates(t.now);

    // Act
    gates.start('init');
    t.advance(400);
    gates.start('init');
    gates.end('init');
    t.advance(300);
    gates.end('init');

    // Assert
    expect(gateMs(gates.spans(), t.now())).toEqual({ init_ms: 400 });
  });

  test('gates overlap: each is measured from its own start', () => {
    // Arrange
    const t = clock();
    const gates = createLaunchGates(t.now);

    // Act
    gates.start('init');
    t.advance(300);
    gates.start('anon_sign_in');
    t.advance(1_200);
    gates.end('anon_sign_in');
    t.advance(100);
    gates.end('init');

    // Assert
    expect(gateMs(gates.spans(), t.now())).toEqual({ init_ms: 1_600, anon_sign_in_ms: 1_200 });
  });
});

describe('createLaunchGates.time: a gate around work that is already running', () => {
  test('resolves with the work result and ends the gate then', async () => {
    // Arrange
    const t = clock();
    const gates = createLaunchGates(t.now);
    let finish: (value: boolean) => void = () => {};
    const work = new Promise<boolean>((resolve) => {
      finish = resolve;
    });

    // Act
    const timed = gates.time('anon_sign_in', work);
    t.advance(900);
    const pendingWhileRunning = pendingGates(gates.spans());
    finish(true);
    const result = await timed;

    // Assert
    expect(result).toBe(true);
    expect(pendingWhileRunning).toContain('anon_sign_in');
    expect(pendingGates(gates.spans())).not.toContain('anon_sign_in');
    expect(gateMs(gates.spans(), t.now())).toEqual({ anon_sign_in_ms: 900 });
  });

  test('a rejection still reaches the caller, and the gate still ends', async () => {
    // Arrange
    const t = clock();
    const gates = createLaunchGates(t.now);
    const failure = new Error('offline');

    // Act
    const timed = gates.time('app_config', Promise.reject(failure));
    const outcome = await timed.then(
      () => 'resolved',
      (error: unknown) => error,
    );
    await Promise.resolve();

    // Assert
    expect(outcome).toBe(failure);
    expect(pendingGates(gates.spans())).not.toContain('app_config');
  });
});

describe('pendingGates: the gates the launch has not got past', () => {
  test('lists every gate, in order, before anything has run', () => {
    // Arrange
    const gates = createLaunchGates(clock().now);

    // Act
    const pending = pendingGates(gates.spans());

    // Assert
    expect(pending).toEqual([...LAUNCH_GATES]);
  });

  test('drops a gate once it ends, and keeps one that started but has not ended or not started', () => {
    // Arrange
    const gates = createLaunchGates(clock().now);
    gates.start('ota_check');
    gates.start('init');
    gates.end('ota_check');

    // Act
    const pending = pendingGates(gates.spans());

    // Assert
    expect(pending).toEqual(['init', 'anon_sign_in', 'app_config']);
  });
});
