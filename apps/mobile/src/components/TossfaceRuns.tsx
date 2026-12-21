import { Tossface } from '@skkuverse/sds';
import { toEmojiRuns } from './emoji-runs.rules';

export function TossfaceRuns({ text }: { text: string }) {
  const runs = toEmojiRuns(text);
  if (!runs.some((run) => run.kind === 'emoji')) return text;
  return runs.map((run, i) =>
    run.kind === 'emoji' ? <Tossface key={i}>{run.value}</Tossface> : run.value,
  );
}
