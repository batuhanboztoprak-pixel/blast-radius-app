import { forwardRef, useEffect, useMemo, useRef, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import MapView from 'react-native-maps';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { snapshotFrame } from '../lib/geo';
import { RARITY_COLOR, rarityFor } from '../lib/cardRarity';
import { t, upper } from '../i18n/core';
import {
  formatDiameter,
  formatDistance,
  formatEnergyMt,
  formatMultiple,
  formatPeople,
  formatShortDate,
  dec,
  hiroshimaPercent,
  type Units,
} from '../physics/format';
import type { ImpactResult, Ring } from '../physics/impact';
import type { RealAsteroid } from '../physics/neo';
import type { ImpactLocation } from '../state/simulation';
import { colors, fonts } from '../theme';
import { AsteroidArt } from './AsteroidArt';
import { FALLBACK_FRAME_RADIUS_M, RING_STYLE, ringLabel } from './rings';

interface Props {
  width: number;
  result: ImpactResult;
  location: ImpactLocation;
  rings: Ring[];
  units: Units;
  /** People killed in this strike, when the world model has it. */
  deaths: number | null;
  /** The NASA asteroid this strike used, if any. */
  realAsteroid: RealAsteroid | null;
  /** Called once the map image is in place and the card is ready to capture. */
  onReady: () => void;
}

const WORDMARK = require('../../assets/brand/wordmark.png');
const WORDMARK_ASPECT = 1543 / 488;
/** Height of the wordmark at the top of the card. */
const BRAND_H = 30;

export const CARD_ASPECT = 3 / 2; // height / width — a trading card, fine for stories and the feed

/**
 * The shareable image. The map is rendered once as a MapKit snapshot and the
 * rings are drawn on top with SVG, so view-shot captures a plain image instead
 * of a live Metal-backed map view.
 */
export const ShareCard = forwardRef<View, Props>(function ShareCard(
  { width, result, location, rings, units, deaths, realAsteroid, onReady },
  ref,
) {
  const height = Math.round(width * CARD_ASPECT);
  const pad = Math.round(width * 0.06);
  const mapW = width - pad * 2;
  // The map takes whatever the text leaves: measure the text block first (it
  // varies with language and place name), then size the map to fill the rest.
  const [textH, setTextH] = useState<number | null>(null);
  const artH = Math.round(width * 0.27);
  const rarity = rarityFor(result.effectiveEnergyMt);
  const rarityColor = RARITY_COLOR[rarity];
  const kind = result.params.composition;
  // Top of the card: wordmark row, then the picture window.
  const brandH = Math.round(pad * 0.8 + BRAND_H) + 10 + artH;
  const MAP_TOP = 14;
  const GAP = Math.round(pad * 0.6);
  const mapH = textH === null ? 0 : Math.max(Math.round(height * 0.3), height - brandH - MAP_TOP - GAP - textH);

  const map = useRef<MapView>(null);
  const [snapshot, setSnapshot] = useState<string | null>(null);

  // Never leave the share button stuck if the map snapshot doesn't come back.
  useEffect(() => {
    const t = setTimeout(onReady, 6000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const frameRadius = rings[0]?.radiusM ?? FALLBACK_FRAME_RADIUS_M;
  const frame = useMemo(
    () => snapshotFrame(location.latitude, location.longitude, frameRadius, mapW, Math.max(mapH, 1)),
    [location.latitude, location.longitude, frameRadius, mapW, mapH],
  );

  async function takeSnapshot() {
    try {
      const uri = await map.current?.takeSnapshot({
        width: mapW,
        height: mapH,
        region: frame.region,
        format: 'png',
        result: 'file',
      });
      if (uri) setSnapshot(uri);
      else onReady();
    } catch {
      // Fall back to capturing without a map background.
      onReady();
    }
  }

  // Text is sized to the card, not the phone's text-size setting: it's an image.
  const fs = (k: number) => ({ fontSize: Math.round(width * k * 10) / 10 });

  const energy = formatEnergyMt(result.effectiveEnergyMt);
  const kicker = upper(
    t('share.kicker', {
      size: formatDiameter(result.params.diameterM, units),
      object: t(`share.object.${result.params.composition}`),
      place: location.label.split(',')[0],
    }),
  );
  const hiroshima =
    result.hiroshimaMultiple < 1
      ? t('share.hiroshimaPercent', { pct: hiroshimaPercent(result.hiroshimaMultiple) })
      : t('share.hiroshimaTimes', { x: formatMultiple(result.hiroshimaMultiple) });

  return (
    <View ref={ref} collapsable={false} style={{ width, height, backgroundColor: colors.bg }}>
      <Svg style={StyleSheet.absoluteFill} width={width} height={height}>
        <Defs>
          <LinearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.bg} />
            <Stop offset="1" stopColor={colors.bgDeep} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width={width} height={height} fill="url(#bg)" />
      </Svg>

      <View style={[styles.brand, { paddingHorizontal: pad, paddingTop: pad * 0.8 }]}>
        <Image source={WORDMARK} style={{ width: BRAND_H * WORDMARK_ASPECT, height: BRAND_H }} resizeMode="contain" />
        <Text style={[styles.rarity, fs(0.034), { color: rarityColor }]} allowFontScaling={false}>
          {t(`card.rarity.${rarity}`)}
        </Text>
      </View>

      <View style={{ marginHorizontal: pad, marginTop: 10 }}>
        <AsteroidArt kind={kind} width={mapW} height={artH} accent={rarityColor} />
        <View style={[styles.artName, { left: 12, bottom: 8 }]} pointerEvents="none">
          <Text style={[styles.artTitle, { fontSize: width * 0.062 }]} allowFontScaling={false}>
            {t(`card.name.${kind}`)} <Text style={{ color: rarityColor }}>{formatDiameter(result.params.diameterM, units)}</Text>
          </Text>
        </View>
      </View>

      {textH !== null && (
        <View style={[styles.map, { marginTop: MAP_TOP, marginHorizontal: pad, width: mapW, height: mapH }]}>
          {snapshot ? (
            <Image source={{ uri: snapshot }} style={{ width: mapW, height: mapH }} onLoad={onReady} />
          ) : (
            <MapView
              ref={map}
              style={{ width: mapW, height: mapH }}
              initialRegion={frame.region}
              userInterfaceStyle="dark"
              scrollEnabled={false}
              zoomEnabled={false}
              rotateEnabled={false}
              pitchEnabled={false}
              showsPointsOfInterests={false}
              onMapReady={takeSnapshot}
            />
          )}
          <Svg style={StyleSheet.absoluteFill} width={mapW} height={mapH} pointerEvents="none">
            {rings.map((r) => {
              const s = RING_STYLE[r.kind];
              return (
                <Circle
                  key={r.kind}
                  cx={mapW / 2}
                  cy={mapH / 2}
                  r={Math.max(r.radiusM * frame.pxPerMeter, r.kind === 'crater' ? 3 : 0)}
                  fill={s.fill}
                  stroke={s.stroke}
                  strokeWidth={1.5}
                />
              );
            })}
            <Circle cx={mapW / 2} cy={mapH / 2} r={3.5} fill={colors.accent} stroke={colors.bg} strokeWidth={1.5} />
          </Svg>
        </View>
      )}

      {/* Text block pinned to the bottom; its measured height sizes the map. */}
      <View
        style={styles.bottom}
        onLayout={(e) => {
          const h = Math.ceil(e.nativeEvent.layout.height);
          setTextH((old) => (old === null ? h : old));
        }}
      >
        <View style={{ paddingHorizontal: pad, paddingTop: pad * 0.8, gap: 4 }}>
          {realAsteroid && (
            <Text style={[styles.nasa, fs(0.03)]} numberOfLines={1} allowFontScaling={false}>
              {upper(t('card.nasa', { name: realAsteroid.name }))} · {t('card.passes', { date: formatShortDate(realAsteroid.approachAt) })}
            </Text>
          )}
          <Text style={[styles.kicker, fs(0.031)]} numberOfLines={2} allowFontScaling={false}>
            {kicker}
          </Text>
          <Text style={[styles.headline, { fontSize: width * 0.07 }]} numberOfLines={2} adjustsFontSizeToFit allowFontScaling={false}>
            {energy.value} {energy.unit} —{'\n'}
            {hiroshima}
          </Text>
        </View>

        <View style={[styles.stats, { paddingHorizontal: pad, paddingTop: pad * 0.5, gap: pad * 0.4 }]}>
          {deaths !== null && (
            <View style={[styles.stat, { borderColor: rarityColor }]}>
              <Text style={[styles.statLabel, fs(0.026)]} allowFontScaling={false}>{t('card.deaths')}</Text>
              <Text style={[styles.statValue, fs(0.045)]} allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit>
                {formatPeople(deaths)}
              </Text>
            </View>
          )}
          <View style={[styles.stat, { borderColor: rarityColor }]}>
            <Text style={[styles.statLabel, fs(0.026)]} allowFontScaling={false}>
              {t(result.craterDiameterM === null ? 'card.airburst' : 'card.crater')}
            </Text>
            <Text style={[styles.statValue, fs(0.045)]} allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit>
              {result.craterDiameterM === null ? formatDistance(result.airburstAltitudeM ?? 0, units) : formatDistance(result.craterDiameterM, units)}
            </Text>
          </View>
        </View>

        <View style={[styles.legend, { paddingHorizontal: pad, paddingTop: pad * 0.6 }]}>
          {[...rings].reverse().map((r) => (
            <View key={r.kind} style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: RING_STYLE[r.kind].color }]} />
              <Text style={[styles.legendText, fs(0.032)]} allowFontScaling={false}>
                {ringLabel(r.kind)} {r.capped ? '>' : ''}
                {formatDistance(r.kind === 'crater' ? r.radiusM * 2 : r.radiusM, units)}
              </Text>
            </View>
          ))}
          {result.airburstAltitudeM !== null && rings.length === 0 && (
            <Text style={[styles.legendText, fs(0.032)]} allowFontScaling={false}>
              {t('share.airburst')}
            </Text>
          )}
        </View>

        <Text style={[styles.flavor, fs(0.03), { paddingHorizontal: pad, paddingTop: pad * 0.5 }]} numberOfLines={1} allowFontScaling={false}>
          {t(`card.flavor.${kind}`)}
        </Text>
        <View style={[styles.footer, { paddingHorizontal: pad, paddingTop: pad * 0.4, paddingBottom: pad * 0.8 }]}>
          <Text style={[styles.footerText, styles.footerLeft, fs(0.028)]} allowFontScaling={false} numberOfLines={1}>
            {t('share.footer')}
          </Text>
          <Text style={[styles.footerText, fs(0.028)]} allowFontScaling={false}>
            {result.seismicMagnitude !== null ? t('share.quake', { m: dec(result.seismicMagnitude, 1) }) : ''}
          </Text>
        </View>
      </View>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderWidth: 3, borderColor: rarityColor, borderRadius: 24 }]} />
    </View>
  );
});

const styles = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  rarity: { fontSize: 11, letterSpacing: 2, fontFamily: fonts.bodySemi },
  artName: { position: 'absolute' },
  artTitle: { color: colors.text, fontFamily: fonts.display, letterSpacing: 1 },
  nasa: { fontSize: 11, letterSpacing: 1, color: colors.accent, fontFamily: fonts.bodySemi },
  stats: { flexDirection: 'row' },
  stat: { flex: 1, borderWidth: 1, borderRadius: 10, paddingVertical: 6, paddingHorizontal: 10, backgroundColor: 'rgba(255,255,255,0.04)' },
  statLabel: { fontSize: 9, letterSpacing: 1.5, color: colors.dim, fontFamily: fonts.bodySemi },
  statValue: { fontSize: 16, color: colors.text, fontFamily: fonts.display },
  flavor: { fontSize: 11, color: colors.muted, fontFamily: fonts.body, fontStyle: 'italic' },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  map: { borderRadius: 20, overflow: 'hidden', backgroundColor: '#0D0A2C' },
  kicker: { fontSize: 11, letterSpacing: 1.5, color: colors.muted, fontFamily: fonts.bodySemi },
  headline: { color: colors.text, fontFamily: fonts.display, lineHeight: undefined },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  legendText: { fontSize: 11, color: colors.text, fontFamily: fonts.bodyMedium },
  footer: { flexDirection: 'row', justifyContent: 'space-between' },
  footerLeft: { flexShrink: 1, marginRight: 8 },
  footerText: { fontSize: 11, color: colors.dim, fontFamily: fonts.body },
});
