/**
 * QUIRK(react-native-marked): `<img>` is overridden because SKKU's image server 404s a request with no
 * Referer, and neither RN's `<Image>` nor the renderer's `Image.getSize` sends one.
 */

import { Fragment, isValidElement, type ReactNode, useMemo } from 'react';
import {
  type ImageStyle,
  Text,
  type TextStyle,
  useWindowDimensions,
  View,
  type ViewStyle,
} from 'react-native';
import {
  Renderer,
  useMarkdown,
  type MarkedStyles,
  type RendererInterface,
} from 'react-native-marked';
import { SdsRadius, SdsSpacing, SdsTypeScale, SdsTypo, wantedSans, type SemanticColors } from '@skkuverse/shared';
import { Pressable, useSemanticColors } from '@skkuverse/sds';
import { logNoticesContentSelect } from '@/platform/analytics';
import { openExternalUrl } from '@/platform/handoff';
import { markdownLinkAction, type MarkdownLinkAction } from './markdown-link.rules';
import { toLinkContact, toTextSegments } from './notice-contacts.rules';
import type { NoticeContact } from './notice-refs.types';
import { toImageSizeHint } from './markdown-image.rules';
import { RefererImage } from './components/RefererImage';

interface Props {
  markdown: string | null;
  /** WHY: sent as the image fetches' Referer. */
  sourceUrl?: string | null;
  onCopyText?: (text: string) => void;
  contacts?: NoticeContact[];
  onContactPress?: (contact: NoticeContact) => void;
}

interface NoticeRendererInputs {
  containerWidth: number;
  referer: string | undefined;
  onCopyText: (text: string) => void;
  contacts: NoticeContact[];
  onContactPress: (contact: NoticeContact) => void;
  contactStyle: TextStyle | undefined;
}

class NoticeRenderer extends Renderer implements RendererInterface {
  private readonly containerWidth: number;
  private readonly referer: string | undefined;
  private readonly onCopyText: (text: string) => void;
  private readonly contacts: NoticeContact[];
  private readonly onContactPress: (contact: NoticeContact) => void;
  private readonly contactStyle: TextStyle | undefined;

  constructor(inputs: NoticeRendererInputs) {
    super();
    this.containerWidth = inputs.containerWidth;
    this.referer = inputs.referer;
    this.onCopyText = inputs.onCopyText;
    this.contacts = inputs.contacts;
    this.onContactPress = inputs.onContactPress;
    this.contactStyle = inputs.contactStyle;
  }

  override text(text: string | ReactNode[], styles?: TextStyle) {
    const segments = typeof text === 'string' ? toTextSegments(text, this.contacts) : [];
    if (!segments.some((segment) => segment.kind === 'contact')) return super.text(text, styles);
    return (
      // eslint-disable-next-line sds/no-rn-text -- a markdown node: react-native-marked hands it its style from the markdown sheet (SdsTypo steps), which a Txt would lay t7 under
      <Text selectable key={this.getKey()} style={styles}>
        {segments.map((segment) =>
          segment.kind === 'text' ? (
            segment.text
          ) : (
            // eslint-disable-next-line sds/no-rn-text -- a markdown node: it nests in the text above and takes the markdown sheet's link style
            <Text
              key={this.getKey()}
              accessibilityRole="button"
              onPress={() => this.onContactPress(segment.contact)}
              style={this.contactStyle}
            >
              {segment.text}
            </Text>
          ),
        )}
      </Text>
    );
  }

  override image(
    uri: string,
    alt?: string,
    _style?: ImageStyle,
    _title?: string,
  ) {
    const { width, height, cleanAlt } = toImageSizeHint(alt);
    return (
      <RefererImage
        key={`img-${uri}`}
        uri={uri}
        alt={cleanAlt}
        containerWidth={this.containerWidth}
        referer={this.referer}
        hintWidth={width}
        hintHeight={height}
      />
    );
  }

  override link(
    children: string | ReactNode[],
    href: string,
    styles?: TextStyle,
    _title?: string,
  ) {
    const action = markdownLinkAction(href);
    return (
      // eslint-disable-next-line sds/no-rn-text -- a markdown node: react-native-marked hands it its style from the markdown sheet (SdsTypo steps), which a Txt would lay t7 under
      <Text
        selectable
        accessibilityRole={action.kind === 'open' ? 'link' : undefined}
        key={this.getKey()}
        onPress={() => this.follow(action)}
        style={styles}
      >
        {children}
      </Text>
    );
  }

  /** WHY: the library's own linked image opens any scheme through `Linking`, so it takes the same action as a text link. */
  override linkImage(
    href: string,
    imageUrl: string,
    alt?: string,
    style?: ImageStyle,
    title?: string,
  ) {
    const action = markdownLinkAction(href);
    return (
      <Pressable
        key={this.getKey()}
        bg="transparent"
        accessibilityRole={action.kind === 'open' ? 'link' : undefined}
        onPress={() => this.follow(action)}
      >
        {this.image(imageUrl, alt, style, title)}
      </Pressable>
    );
  }

  private follow(action: MarkdownLinkAction) {
    const contact = toLinkContact(action, this.contacts);
    if (contact !== null) {
      this.onContactPress(contact);
      return;
    }
    if (action.kind === 'open') {
      logNoticesContentSelect({ content_type: 'detail_markdown_link', item_id: action.url });
      // WHY: the external browser, not the in-app shell: this renders inside a sheet, and a router.push
      // from there lands behind the sheet, so nothing seems to happen.
      void openExternalUrl(action.url);
      return;
    }
    logNoticesContentSelect({ content_type: 'detail_markdown_contact', item_id: action.contact });
    this.onCopyText(action.value);
  }

  // QUIRK(react-native): a Text cannot hold the image's animated skeleton, so a paragraph with an image is a View.
  override paragraph(children: ReactNode[], styles?: ViewStyle) {
    const hasImage = children.some(
      (child) => isValidElement(child) && (child.type === RefererImage || child.type === Pressable),
    );
    if (hasImage) {
      return (
        <View key={this.getKey()} style={styles}>
          {children}
        </View>
      );
    }
    return (
      // eslint-disable-next-line sds/no-rn-text -- a markdown node: react-native-marked hands it its style from the markdown sheet (SdsTypo steps), which a Txt would lay t7 under
      <Text selectable key={this.getKey()} style={styles as TextStyle}>
        {children}
      </Text>
    );
  }
}

/** QUIRK(react-native-marked): it takes a plain style object, so the styles are built from roles, not createThemedStyles. */
function markdownStylesFor(color: SemanticColors): MarkedStyles {
  const headingBase: TextStyle = {
    color: color.fg.neutral,
    ...wantedSans('700'),
  };
  return {
    text: {
      ...SdsTypo.t6Regular,
      color: color.fg.neutral,
    },
    paragraph: {
      marginVertical: SdsSpacing.x1_5,
    },
    h1: { ...headingBase, ...SdsTypeScale.t10, marginTop: SdsSpacing.x3_5, marginBottom: SdsSpacing.x2 },
    h2: { ...headingBase, ...SdsTypeScale.t9, marginTop: SdsSpacing.x3, marginBottom: SdsSpacing.x1_5 },
    h3: { ...headingBase, ...SdsTypeScale.t8, marginTop: SdsSpacing.x2_5, marginBottom: SdsSpacing.x1 },
    h4: { ...headingBase, ...SdsTypeScale.t6, marginTop: SdsSpacing.x2, marginBottom: SdsSpacing.x1 },
    h5: { ...headingBase, ...SdsTypeScale.t5, marginTop: SdsSpacing.x2, marginBottom: SdsSpacing.x1 },
    h6: { ...headingBase, ...SdsTypeScale.t4, marginTop: SdsSpacing.x2, marginBottom: SdsSpacing.x1 },
    link: {
      color: color.fg.informative,
      textDecorationLine: 'underline',
    },
    strong: { ...wantedSans('700') },
    em: { fontStyle: 'italic' },
    strikethrough: { textDecorationLine: 'line-through' },
    li: { marginVertical: SdsSpacing.x0_5 },
    table: {
      borderWidth: 1,
      borderColor: color.stroke.neutralMuted,
      marginVertical: SdsSpacing.x2,
    },
    tableRow: {
      borderBottomWidth: 0.5,
      borderColor: color.stroke.neutralMuted,
    },
    tableCell: {
      padding: SdsSpacing.x1_5,
      borderRightWidth: 0.5,
      borderColor: color.stroke.neutralMuted,
    },
    // QUIRK(react-native-marked): 8.3 spreads this over the surrounding text style, not under it, so the step is restated.
    codespan: {
      ...SdsTypeScale.t6,
      // eslint-disable-next-line sds/no-font-family-literal -- a code span needs a monospace face, and SDS has no mono token yet
      fontFamily: 'Courier',
      backgroundColor: color.bg.neutralMuted,
      color: color.fg.neutral,
    },
    code: {
      backgroundColor: color.bg.neutralMuted,
      padding: SdsSpacing.x2,
      marginVertical: SdsSpacing.x1_5,
      borderRadius: SdsRadius.r1_5,
    },
    blockquote: {
      borderLeftWidth: 3,
      borderLeftColor: color.stroke.neutralMuted,
      paddingLeft: SdsSpacing.x2_5,
      marginVertical: SdsSpacing.x1_5,
    },
  };
}

const NO_CONTACTS: NoticeContact[] = [];

export function NoticeMarkdownView({ markdown, sourceUrl, onCopyText, contacts, onContactPress }: Props) {
  const { width } = useWindowDimensions();
  // WHY: NoticeBodyScreen pads the body 20 on each side; a wider image overflows it.
  const contentWidth = width - 40;
  const noop = useMemo(() => () => {}, []);
  const color = useSemanticColors();
  const markdownStyles = useMemo(() => markdownStylesFor(color), [color]);

  const renderer = useMemo(
    () =>
      new NoticeRenderer({
        containerWidth: contentWidth,
        referer: sourceUrl ?? undefined,
        onCopyText: onCopyText ?? noop,
        contacts: contacts ?? NO_CONTACTS,
        onContactPress: onContactPress ?? noop,
        contactStyle: markdownStyles.link,
      }),
    [contentWidth, sourceUrl, onCopyText, contacts, onContactPress, noop, markdownStyles],
  );

  const elements = useMarkdown(markdown ?? '', { renderer, styles: markdownStyles });

  if (!markdown || markdown.trim() === '') return null;

  return (
    <View>
      {elements.map((element, index) => (
        <Fragment key={index}>{element}</Fragment>
      ))}
    </View>
  );
}
