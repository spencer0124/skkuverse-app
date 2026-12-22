import { ScrollView, View } from 'react-native';
import { Stack } from 'expo-router';
import { Button, Chip, FixedBottomCTA, TextField, Txt, createThemedStyles } from '@skkuverse/sds';
import { SdsSpacing } from '@skkuverse/shared';
import { TaxiPlacePicker } from './components/TaxiPlacePicker';
import { TaxiSignInGate } from './components/TaxiSignInGate';
import { TaxiTimeWheel } from './components/TaxiTimeWheel';
import { useTaxiGate } from './useTaxiGate';
import { useTaxiNew } from './useTaxiNew';

export function TaxiNewScreen() {
  const gate = useTaxiGate();
  if (gate.showsSignIn) {
    return (
      <>
        <Stack.Screen options={{ title: '모집하기' }} />
        <TaxiSignInGate onSignIn={gate.onSignIn} loading={gate.signingIn} error={gate.signInError} />
      </>
    );
  }
  return <TaxiCompose />;
}

const SECTION_MARKS = {
  required: { text: '*', typography: 't6', color: 'critical', isBold: true, spoken: '필수' },
  optional: { text: '선택', typography: 't4', color: 'neutralSubtle', isBold: false, spoken: '선택' },
} as const;

interface SectionProps {
  title: string;
  mark: keyof typeof SECTION_MARKS;
  counter?: string;
  children: React.ReactNode;
}

function Section({ title, mark, counter, children }: SectionProps) {
  const styles = useStyles();
  const { text, typography, color, isBold, spoken } = SECTION_MARKS[mark];
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Txt typography="t6" fontWeight="bold" color="neutral" accessibilityLabel={`${title}, ${spoken}`}>
          {`${title} `}
          <Txt typography={typography} fontWeight={isBold ? 'bold' : 'regular'} color={color}>
            {text}
          </Txt>
        </Txt>
        {counter !== undefined ? (
          <Txt typography="t5" color="neutralSubtle">
            {counter}
          </Txt>
        ) : null}
      </View>
      {children}
    </View>
  );
}

function TaxiCompose() {
  const styles = useStyles();
  const form = useTaxiNew();
  const { draft } = form;
  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: '모집하기' }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" scrollEnabled={form.canScrollPage}>
        <Section title="날짜" mark="required">
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <Chip.RadioRoot value={draft.dateKey} onValueChange={form.onDate} style={styles.chips}>
              {form.dateChoices.map((choice) => (
                <Chip.RadioItem key={choice.key} value={choice.key}>
                  <Chip.Label>{choice.label}</Chip.Label>
                </Chip.RadioItem>
              ))}
            </Chip.RadioRoot>
          </ScrollView>
        </Section>
        <Section title="출발 시각" mark="required">
          <TaxiTimeWheel minute={draft.minute} onChange={form.onMinute} onHoldChange={form.onWheelHold} />
          {form.issueOf('when') !== null ? (
            <Txt typography="t3" color="critical" style={styles.hint}>
              {form.issueOf('when')}
            </Txt>
          ) : null}
        </Section>
        <Section title="출발" mark="required">
          <TaxiPlacePicker
            label="출발 장소"
            placeholder="출발 장소를 적어주세요"
            choices={form.choices}
            status={form.placesStatus}
            selected={draft.from.choice}
            detail={draft.from.detail}
            error={form.issueOf('from')}
            onChoice={(group) => form.onPlaceChoice('from', group)}
            onDetail={(detail) => form.onPlaceDetail('from', detail)}
            onRetry={form.onRetryPlaces}
          />
        </Section>
        <Section title="도착" mark="required">
          <TaxiPlacePicker
            label="도착 장소"
            placeholder="도착 장소를 적어주세요"
            choices={form.choices}
            status={form.placesStatus}
            selected={draft.to.choice}
            detail={draft.to.detail}
            error={form.issueOf('to')}
            onChoice={(group) => form.onPlaceChoice('to', group)}
            onDetail={(detail) => form.onPlaceDetail('to', detail)}
            onRetry={form.onRetryPlaces}
          />
        </Section>
        <Section title="특이사항" mark="optional" counter={form.noteCounter}>
          <View style={styles.field}>
            <TextField
              variant="box"
              focusTone="neutral"
              accessibilityLabel="특이사항"
              value={draft.note}
              onChangeText={form.onNote}
              help={form.issueOf('note') ?? undefined}
              hasError={form.issueOf('note') !== null}
            />
          </View>
        </Section>
        {form.error ? (
          <Txt typography="t4" color="critical" style={styles.hint}>
            {form.error}
          </Txt>
        ) : null}
      </ScrollView>
      <FixedBottomCTA>
        <Button tone="brand" size="large" display="block" loading={form.creating} onPress={form.onSubmit}>
          모집하기
        </Button>
      </FixedBottomCTA>
    </View>
  );
}

const useStyles = createThemedStyles(({ color }) => ({
  container: {
    flex: 1,
    backgroundColor: color.bg.layerDefault,
  },
  content: {
    paddingVertical: SdsSpacing.x4,
    paddingBottom: SdsSpacing.x16,
    gap: SdsSpacing.x6,
  },
  section: {
    gap: SdsSpacing.x3,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SdsSpacing.gutter,
  },
  chips: {
    flexDirection: 'row',
    gap: SdsSpacing.x2,
    paddingHorizontal: SdsSpacing.gutter,
  },
  field: {
    paddingHorizontal: SdsSpacing.gutter,
  },
  hint: {
    paddingHorizontal: SdsSpacing.gutter,
  },
}));
