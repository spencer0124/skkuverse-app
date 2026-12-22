import { ScrollView, View } from 'react-native';
import { Stack } from 'expo-router';
import { Button, Chip, FixedBottomCTA, TextField, Txt, createThemedStyles } from '@skkuverse/sds';
import { SdsSpacing } from '@skkuverse/shared';
import { TaxiSignInGate } from './components/TaxiSignInGate';
import { TaxiSpotPicker } from './components/TaxiSpotPicker';
import { TaxiTimeField } from './components/TaxiTimeField';
import { TAXI_ROUTES, TAXI_ROUTE_LABELS } from './taxi.constants';
import { useTaxiGate } from './useTaxiGate';
import { useTaxiNew } from './useTaxiNew';

export function TaxiNewScreen() {
  const gate = useTaxiGate();
  if (gate.showsSignIn) {
    return (
      <>
        <Stack.Screen options={{ title: '팟 만들기' }} />
        <TaxiSignInGate onSignIn={gate.onSignIn} loading={gate.signingIn} error={gate.signInError} />
      </>
    );
  }
  return <TaxiCompose />;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.section}>
      <Txt typography="t6" fontWeight="bold" color="neutral" style={styles.sectionTitle}>
        {title}
      </Txt>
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
      <Stack.Screen options={{ title: '팟 만들기' }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Section title="방향">
          <Chip.RadioRoot value={draft.route} onValueChange={(value) => form.onRouteChange(TAXI_ROUTES.find((route) => route === value) ?? draft.route)} style={styles.chips}>
            {TAXI_ROUTES.map((route) => (
              <Chip.RadioItem key={route} value={route}>
                <Chip.Label>{TAXI_ROUTE_LABELS[route]}</Chip.Label>
              </Chip.RadioItem>
            ))}
          </Chip.RadioRoot>
        </Section>
        <Section title="출발 장소">
          <TaxiSpotPicker
            spots={form.spots}
            status={form.spotsStatus}
            selected={draft.spot}
            onPick={form.onSpotPick}
            onCustom={form.onCustomSpot}
            onCustomText={form.onCustomText}
            onRetry={form.onRetrySpots}
          />
        </Section>
        <Section title="날짜">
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
        <Section title="출발 시간대">
          <TaxiTimeField label="부터" minute={draft.fromMinute} onChange={form.onFromMinute} />
          <TaxiTimeField label="까지" minute={draft.toMinute} onChange={form.onToMinute} />
          <Txt typography="t5" color="neutralMuted" style={styles.hint}>
            {form.rangeSummary}
          </Txt>
        </Section>
        <Section title="특이사항 (선택)">
          <View style={styles.field}>
            <TextField variant="box" label="특이사항" value={draft.note} onChangeText={form.onNote} help="한 줄, 100자까지 입력할 수 있어요" />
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
          팟 만들기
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
  sectionTitle: {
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
