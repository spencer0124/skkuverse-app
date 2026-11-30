import { useCallback, useMemo, useRef, useState } from 'react';
import * as Clipboard from 'expo-clipboard';
import { useT } from '@skkuverse/shared';
import { useSemanticColors } from '@skkuverse/sds';
import { logNoticesContentSelect } from '@/platform/analytics';
import { openExternalUrl, openWebLink } from '@/platform/handoff';
import { useNoticeBrief } from './useNoticeBrief';
import { noticeInAppBrowserOptions } from './useNoticeDetailScreen';
import { toFullBodyMarkdown } from './notice-brief.rules';
import { toNoticeContacts } from './notice-contacts.rules';
import { toMailtoHref, toTelHref } from './notice-refs.rules';
import type { NoticeContact, NoticeContactChoice } from './notice-refs.types';

export function useNoticeBodyScreen(sourceId: string, articleNo: number) {
  const { t } = useT();
  const color = useSemanticColors();
  const { brief, isLoading, refetch } = useNoticeBrief(sourceId, articleNo);
  const [toastText, setToastText] = useState<string | null>(null);
  const [contact, setContact] = useState<NoticeContact | null>(null);
  const [contactSheetOpen, setContactSheetOpen] = useState(false);
  const pendingChoice = useRef<NoticeContactChoice | null>(null);
  const markdown = useMemo(() => (brief ? toFullBodyMarkdown(brief.body) : null), [brief]);
  const contacts = useMemo(() => (brief ? toNoticeContacts(brief.refs) : []), [brief]);
  const sourceUrl = brief?.source.url ?? null;
  const itemId = `${sourceId}/${articleNo}`;

  const onCopy = useCallback(
    (text: string) => {
      void Clipboard.setStringAsync(text);
      setToastText(t('notices.copied'));
    },
    [t],
  );

  const onLinkOpen = useCallback(
    (url: string) => {
      void openWebLink(url, {
        ...noticeInAppBrowserOptions,
        controlsColor: color.fg.brand,
        toolbarColor: color.bg.layerDefault,
      });
    },
    [color],
  );

  const onContactPress = useCallback((pressed: NoticeContact) => {
    pendingChoice.current = null;
    setContact(pressed);
    setContactSheetOpen(true);
  }, []);

  const onContactChoose = useCallback((choice: NoticeContactChoice) => {
    pendingChoice.current = choice;
    setContactSheetOpen(false);
  }, []);

  // QUIRK(gorhom-bottom-sheet): the dialer, the mail app and the toast all land under a sheet still on screen, so the choice runs once it has dismissed.
  const onContactSheetDismiss = useCallback(() => {
    setContactSheetOpen(false);
    const choice = pendingChoice.current;
    pendingChoice.current = null;
    if (choice === null || contact === null) return;
    const isPhone = contact.kind === 'phone';
    if (choice === 'copy') {
      logNoticesContentSelect({ content_type: 'detail_markdown_contact', item_id: isPhone ? 'tel' : 'mailto' });
      onCopy(contact.value);
      return;
    }
    logNoticesContentSelect({ content_type: isPhone ? 'detail_line_call' : 'detail_line_email', item_id: itemId });
    void openExternalUrl(isPhone ? toTelHref(contact.value) : toMailtoHref(contact.value));
  }, [contact, itemId, onCopy]);

  return {
    status: brief ? ('ready' as const) : isLoading ? ('loading' as const) : ('error' as const),
    markdown,
    sourceUrl,
    contacts,
    contact,
    contactSheetOpen,
    toastText,
    onCopy,
    onContactPress,
    onLinkOpen,
    onContactChoose,
    onContactSheetDismiss,
    onRetry: refetch,
    onToastClose: () => setToastText(null),
  };
}
