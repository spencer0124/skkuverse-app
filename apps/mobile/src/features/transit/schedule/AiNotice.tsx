// WHY: no glow, since the notices are pinned at the scroller's top edge, which would clip the halo.
import { StarFourIcon } from 'phosphor-react-native';
import { ActionableCallout, Callout } from '@skkuverse/sds';
import { TossfaceRuns } from '@/components/TossfaceRuns';
import { COMPACT_CALLOUT } from './InfoBanner';
import { useNoticeLink } from './components/useNoticeLink';
import type { LinkAction } from '../transit.types';

export function AiNotice({ text, link }: { text: string; link?: LinkAction }) {
  const linkProps = useNoticeLink(link);
  const callout = {
    tone: 'ai',
    prefixIcon: <StarFourIcon weight="fill" />,
    description: <TossfaceRuns text={text} />,
    style: COMPACT_CALLOUT,
  } as const;
  return linkProps ? <ActionableCallout {...callout} {...linkProps} /> : <Callout {...callout} />;
}
