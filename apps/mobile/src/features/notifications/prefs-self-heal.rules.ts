export async function writeWithSelfHeal<T>({
  write,
  ensure,
  isRecoverable,
  onEnsureError,
}: {
  write: () => Promise<T>;
  ensure: () => Promise<unknown>;
  isRecoverable: (err: unknown) => boolean;
  onEnsureError?: (err: unknown) => void;
}): Promise<T> {
  try {
    return await write();
  } catch (writeErr) {
    if (!isRecoverable(writeErr)) throw writeErr;

    try {
      await ensure();
    } catch (ensureErr) {
      onEnsureError?.(ensureErr);
      throw writeErr;
    }

    return await write();
  }
}
