export type PreUnregister = {
  landed: () => Promise<void>;
  issued: () => Promise<void>;
  abort: () => void;
};

export function startPreUnregister(opts: {
  run: (signal: AbortSignal, onIssued: () => void) => Promise<void>;
  timeoutMs: number;
  onLandTimeout: () => void;
}): PreUnregister {
  const controller = new AbortController();
  let markIssued: () => void = () => {};
  const issuedSignal = new Promise<void>((resolve) => {
    markIssued = resolve;
  });
  const done = opts.run(controller.signal, markIssued).then(
    () => undefined,
    () => undefined,
  );
  done.then(markIssued);
  const stop = () => {
    controller.abort();
    markIssued();
  };

  const within = async (work: Promise<void>): Promise<boolean> => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const bound = new Promise<false>((resolve) => {
      timer = setTimeout(() => resolve(false), opts.timeoutMs);
    });
    const inTime = await Promise.race([work.then(() => true), bound]);
    clearTimeout(timer);
    if (!inTime) stop();
    return inTime;
  };

  let landed: Promise<void> | null = null;
  let issued: Promise<void> | null = null;
  return {
    landed: () =>
      (landed ??= within(done).then((inTime) => {
        if (!inTime) opts.onLandTimeout();
      })),
    issued: () => (issued ??= within(issuedSignal).then(() => undefined)),
    abort: stop,
  };
}

export const NO_PRE_UNREGISTER: PreUnregister = {
  landed: async () => {},
  issued: async () => {},
  abort: () => {},
};
