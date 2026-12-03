// Chapter 14 worked-example & misconception micro-boards (Spread, Histograms & Std Dev).
import { drawCoordGraph, drawBoxStemPlot, drawStaircase } from '@saxster/atlas/board_diagrams.js';
import { defineBoard } from './factory.js';
import { ch14MovingAvgModel, ch14StemIqrModel, ch14Model } from '../models/vol4.js';

export const CH14_BOARDS = [
  defineBoard(
    {
      id: 'ch14-moving-avg',
      chapter: 14,
      sectionCode: '14.1',
      kind: 'example',
      schoolTopicCodes: [],
    },
    v => {
      const m = ch14MovingAvgModel(v);
      const rawPts = m.vals.map((y, idx) => [idx + 1, y]);
      const yStep = m.yMax <= 25 ? 5 : 10;
      const yTicks = [];
      for (let y = 0; y <= m.yMax; y += yStep) yTicks.push(y);
      return {
        title: `Smooth daily ${m.unit} with a 3-day moving average`,
        prompt: `Readings across four days are {given:${m.vals.join(', ')}}. Average each 3-day window to see the trend.`,
        sayBack: 'A time series plots readings in time order, and a moving average smooths bumps to show the trend.',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          const curves = [{ points: rawPts, role: 'given', width: 2.2, dashed: true }];
          const points = rawPts.map(([x, y]) => ({ x, y, role: 'given', label: String(y), dx: 6, dy: -8 }));
          if (i === 0) {
            points.push({ x: 2, y: m.ma1, role: 'moves', label: `MA1=${m.ma1}`, dx: -36, dy: -12 });
          } else {
            curves.push({ points: [[2, m.ma1], [3, m.ma2]], role: 'proven', width: 3.2, animate: true });
            points.push(
              { x: 2, y: m.ma1, role: 'proven', label: `MA1=${m.ma1}`, dx: -36, dy: -12 },
              { x: 3, y: m.ma2, role: 'proven', label: `MA2=${m.ma2}`, dx: 8, dy: 14 },
            );
          }
          return drawCoordGraph({
            banner: i === 0
              ? `FIRST 3-DAY WINDOW: (${m.vals[0]} + ${m.vals[1]} + ${m.vals[2]}) ÷ 3 = ${m.ma1}`
              : `SMOOTHED TREND LINE: ${m.ma1} → ${m.ma2} (${m.unit.toUpperCase()} RISING STEADILY)`,
            xMin: 0.5,
            xMax: 4.5,
            yMin: 0,
            yMax: m.yMax,
            xTicks: [1, 2, 3, 4],
            yTicks,
            curves,
            points,
          }, pose);
        },
        steps: [
          {
            id: 'ma1',
            label: 'Average the first three days',
            math: `\\frac{{given:${m.vals[0]} + ${m.vals[1]} + ${m.vals[2]}}}{3} = \\frac{${m.sum1}}{3} = {moves:${m.ma1}}`,
            reason: `Days 1 to 3 sum to ${m.sum1}, giving a middle average of ${m.ma1}.`,
            caption: `The first 3-day moving average is (${m.vals[0]} + ${m.vals[1]} + ${m.vals[2]}) ÷ 3 = {moves:${m.ma1}}.`,
          },
          {
            id: 'ma2',
            label: 'Slide the window forward by one day',
            kind: 'answer',
            math: `\\frac{{given:${m.vals[1]} + ${m.vals[2]} + ${m.vals[3]}}}{3} = \\frac{${m.sum2}}{3} = {proven:${m.ma2}}`,
            reason: `Drop day 1 and include day 4 to trace the rising trend from ${m.ma1} to ${m.ma2}.`,
            caption: `Sliding one day forward gives the second moving average {proven:${m.ma2}}.`,
          },
        ],
      };
    },
    3,
  ),

  defineBoard(
    {
      id: 'ch14-stem-iqr',
      chapter: 14,
      sectionCode: '14.2',
      kind: 'example',
      schoolTopicCodes: [],
    },
    v => {
      const m = ch14StemIqrModel(v);
      const minAxis = Math.max(0, Math.floor((m.low - 4) / 5) * 5);
      const maxAxis = Math.ceil((m.high + 4) / 5) * 5;
      const firstRow = m.stemRows[0];
      return {
        title: `Find median and IQR from a stem-and-leaf list`,
        prompt: `Ordered data: {given:${m.vals.join(', ')}}. Keep every exact digit, then measure the middle half.`,
        sayBack: 'A stem-and-leaf diagram keeps every value in order; the interquartile range Q3 − Q1 measures the middle half.',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          if (i === 0) {
            return drawBoxStemPlot({
              mode: 'stem',
              banner: `STEM-AND-LEAF KEEPS ALL 7 EXACT VALUES IN ORDER`,
              rows: m.stemRows.map(r => ({
                ...r,
                highlight: Number(r.stem) === Math.floor(m.median / 10),
              })),
              keyLabel: `Key: ${firstRow.stem} | ${firstRow.leaves[0]} means ${m.vals[0]} ${m.unit}`,
            }, pose);
          }
          return drawBoxStemPlot({
            banner: i === 1
              ? `4TH VALUE IS THE MEDIAN: ${m.median}`
              : `Q1 = ${m.q1}, Q3 = ${m.q3} → IQR = ${m.q3} − ${m.q1} = ${m.iqr}`,
            min: minAxis,
            max: maxAxis,
            low: m.low,
            q1: m.q1,
            median: m.median,
            q3: m.q3,
            high: m.high,
            iqrLabel: i >= 2 ? `IQR = ${m.q3} − ${m.q1} = ${m.iqr}` : `Median = ${m.median}`,
          }, pose);
        },
        steps: [
          {
            id: 'si1',
            label: 'Read the ordered values from the stem-and-leaf plot',
            math: `{given:${m.vals.join(', ')}}`,
            reason: 'Stems hold tens and leaves hold ones, keeping every single value intact.',
            caption: `All 7 values sit in order from ${m.low} up to ${m.high}.`,
          },
          {
            id: 'si2',
            label: 'Mark the 4th value as the median',
            math: `\\text{Median} = {moves:${m.median}}`,
            reason: `Three values (${m.lowerHalf.join(', ')}) sit below ${m.median} and three (${m.upperHalf.join(', ')}) sit above.`,
            caption: `The middle (4th) value is the median {moves:${m.median}}.`,
          },
          {
            id: 'si3',
            label: 'Find Q1, Q3, and the interquartile range',
            kind: 'answer',
            math: `Q_1 = {given:${m.q1}},   Q_3 = {given:${m.q3}}  ->  \\text{IQR} = ${m.q3} − ${m.q1} = {proven:${m.iqr}}`,
            reason: `Middle of lower half is ${m.q1}; middle of upper half is ${m.q3}; subtract them.`,
            caption: `The middle half spans from ${m.q1} to ${m.q3}, giving IQR = {proven:${m.iqr}}.`,
          },
        ],
      };
    },
    3,
  ),

  defineBoard(
    {
      id: 'ch14-iqr-trap',
      chapter: 14,
      sectionCode: '14.2',
      kind: 'mistake',
      schoolTopicCodes: [],
      misconceptionIds: ['range-for-iqr'],
      ctaLabel: 'See why IQR uses the middle half, not max − min',
    },
    v => {
      const m = ch14StemIqrModel(v);
      const minAxis = Math.max(0, Math.floor((m.low - 4) / 5) * 5);
      const maxAxis = Math.ceil((m.high + 4) / 5) * 5;
      return {
        title: 'Why IQR is Q3 − Q1, never max − min',
        sayBack: 'Range stretches from lowest to highest; IQR measures only the middle box from Q1 to Q3.',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          return drawBoxStemPlot({
            banner: i === 0
              ? `MAX − MIN = ${m.high} − ${m.low} = ${m.fullRange} IS FULL RANGE — NOT IQR`
              : `MIDDLE BOX WIDTH: Q3 − Q1 = ${m.q3} − ${m.q1} = ${m.iqr} ✓`,
            min: minAxis,
            max: maxAxis,
            low: m.low,
            q1: m.q1,
            median: m.median,
            q3: m.q3,
            high: m.high,
            iqrLabel: i === 0 ? `Range = ${m.fullRange} (whisker to whisker)` : `IQR = ${m.iqr} (box width)`,
          }, pose);
        },
        steps: [
          {
            id: 'it1',
            label: 'Subtracting extremes gives full range, not IQR',
            kind: 'mistake',
            math: `{moves:${m.high} − ${m.low} = ${m.fullRange}}   (\\text{full range})`,
            reason: `One extreme reading like ${m.high} stretches the whiskers far wider than the middle crowd.`,
            caption: `Using max − min gives the full range {moves:${m.fullRange}}, pulled by the outer ends.`,
          },
          {
            id: 'it2',
            label: 'Measure only the box from Q1 to Q3',
            kind: 'answer',
            math: `\\text{IQR} = {proven:${m.q3} − ${m.q1} = ${m.iqr}}`,
            reason: 'The interquartile range ignores the outer quarters so extreme values cannot distort spread.',
            caption: `Subtracting Q3 − Q1 gives the middle-half spread {proven:${m.iqr}}.`,
          },
        ],
      };
    },
    3,
  ),

  defineBoard(
    {
      id: 'ch14-histogram-area',
      chapter: 14,
      sectionCode: '14.3',
      kind: 'example',
      schoolTopicCodes: ['10.3'],
    },
    v => {
      const m = ch14Model(v);
      return {
        title: 'Read counts from an unequal-width histogram',
        prompt: 'When bar widths differ, {proven:count = width × height} (area, not height).',
        sayBack: 'On an unequal-width histogram, the area of each bar is the number of items.',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          return drawStaircase({
            banner: i === 0
              ? `BAR 1 IS TALLER (${m.b1.fd}), BAR 2 IS WIDER (${m.b2.w})`
              : `AREAS: ${m.b1.w}×${m.b1.fd} = ${m.b1.count} vs ${m.b2.w}×${m.b2.fd} = ${m.b2.count} (BAR 2 HAS MORE)`,
            maxVal: m.maxFd,
            touching: true,
            yLabel: 'DENSITY',
            bars: [
              {
                width: m.b1.w,
                value: m.b1.fd,
                topLabel: `h = ${m.b1.fd}`,
                insideLabel: i >= 1 ? `Area=${m.b1.count}` : `w=${m.b1.w}`,
                bottomLabel: m.b1.range,
                role: 'given',
                active: i === 0,
              },
              {
                width: m.b2.w,
                value: m.b2.fd,
                topLabel: `h = ${m.b2.fd}`,
                insideLabel: i >= 1 ? `Area=${m.b2.count}` : `w=${m.b2.w}`,
                bottomLabel: m.b2.range,
                role: 'proven',
                active: i >= 1,
              },
            ],
          }, pose);
        },
        steps: [
          {
            id: 'h1',
            label: 'Find the first bar’s area',
            math: `{given:${m.b1.w}} × {given:${m.b1.fd}} = {given:${m.b1.count}}`,
            reason: `Width ${m.b1.w} times density ${m.b1.fd} holds ${m.b1.count} items.`,
            caption: `Bar 1 has width ${m.b1.w} and height ${m.b1.fd}, holding {given:${m.b1.count} items}.`,
          },
          {
            id: 'h2',
            label: 'Find the wider bar’s area',
            kind: 'answer',
            math: `{proven:${m.b2.w}} × {proven:${m.b2.fd}} = {proven:${m.b2.count}}`,
            reason: `Even though bar 2 is shorter, its wider bin gives ${m.b2.count} items—more than bar 1.`,
            caption: `Bar 2 has width ${m.b2.w} and height ${m.b2.fd}, holding {proven:${m.b2.count} items}.`,
          },
        ],
      };
    },
    3,
  ),

  defineBoard(
    {
      id: 'ch14-hist-trap',
      chapter: 14,
      sectionCode: '14.3',
      kind: 'mistake',
      schoolTopicCodes: [],
      misconceptionIds: ['density-as-frequency', 'boundary-for-width'],
      ctaLabel: 'See why the tallest bar can hold fewer items',
    },
    v => {
      const m = ch14Model(v);
      return {
        title: 'Why the tallest bar does not always have the most items',
        sayBack: 'Always multiply width by height on unequal bins; height alone ignores how wide the bin is.',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          return drawStaircase({
            banner: i === 0
              ? `BAR 1: w=${m.b1.w}, h=${m.b1.fd} vs BAR 2: w=${m.b2.w}, h=${m.b2.fd}`
              : (i === 1
                ? `READING HEIGHT ALONE PICKS BAR 1 (${m.b1.fd} > ${m.b2.fd}) — WRONG`
                : `MULTIPLYING WIDTH × HEIGHT SHOWS ${m.b2.count} > ${m.b1.count} ✓`),
            maxVal: m.maxFd,
            touching: true,
            yLabel: 'DENSITY',
            bars: [
              {
                width: m.b1.w,
                value: m.b1.fd,
                topLabel: String(m.b1.fd),
                insideLabel: i >= 2 ? String(m.b1.count) : '?',
                bottomLabel: `w=${m.b1.w}`,
                role: i === 1 ? 'moves' : 'given',
              },
              {
                width: m.b2.w,
                value: m.b2.fd,
                topLabel: String(m.b2.fd),
                insideLabel: i >= 2 ? String(m.b2.count) : '?',
                bottomLabel: `w=${m.b2.w}`,
                role: 'proven',
                active: i >= 2,
              },
            ],
          }, pose);
        },
        steps: [
          {
            id: 'ht-pred',
            label: 'Predict which bar holds more items',
            kind: 'predict-gate',
            math: `\\text{Bar 1: } ${m.b1.w} × ${m.b1.fd}   \\text{ vs }   \\text{Bar 2: } ${m.b2.w} × ${m.b2.fd}`,
            reason: 'Look at both width and height before deciding.',
            caption: 'Bar 1 is taller, while Bar 2 is wider. Predict which bar holds more items.',
            predict: {
              prompt: 'Which bar holds more items?',
              choices: [
                {
                  id: 'bar1',
                  label: `Bar 1 (taller at h = ${m.b1.fd})`,
                  role: 'moves',
                  isCorrect: false,
                  feedback: `Height ignores bin width — Bar 1 holds only ${m.b1.w} × ${m.b1.fd} = ${m.b1.count}.`,
                },
                {
                  id: 'bar2',
                  label: `Bar 2 (wider at w = ${m.b2.w})`,
                  role: 'proven',
                  isCorrect: true,
                  feedback: `Right — Bar 2 area is ${m.b2.w} × ${m.b2.fd} = ${m.b2.count}, beating ${m.b1.count}.`,
                },
                {
                  id: 'same',
                  label: 'Both hold the same count',
                  role: 'given',
                  isCorrect: false,
                  feedback: `Check both areas: ${m.b1.count} and ${m.b2.count} are not equal.`,
                },
              ],
            },
          },
          {
            id: 'ht1',
            label: 'Height alone misleads on unequal widths',
            kind: 'mistake',
            math: `{moves:${m.b1.fd} > ${m.b2.fd}} \\text{ ignores width } ${m.b2.w}`,
            reason: `Bar 2 spans a wider class interval (${m.b2.w}) than Bar 1 (${m.b1.w}).`,
            caption: `Comparing heights {moves:${m.b1.fd} vs ${m.b2.fd}} forgets Bar 2 is much wider.`,
          },
          {
            id: 'ht2',
            label: 'Compare areas instead',
            kind: 'answer',
            math: `{proven:${m.b2.w} × ${m.b2.fd} = ${m.b2.count}} > {given:${m.b1.w} × ${m.b1.fd} = ${m.b1.count}}`,
            reason: `Area equals frequency: ${m.b2.count} items beat ${m.b1.count} items.`,
            caption: `Areas prove Bar 2 holds {proven:${m.b2.count}}, beating Bar 1’s ${m.b1.count}.`,
          },
        ],
      };
    },
    3,
  ),

  defineBoard(
    {
      id: 'ch14-mean-sd',
      chapter: 14,
      sectionCode: '14.4',
      kind: 'example',
      schoolTopicCodes: [],
    },
    v => {
      const m = ch14Model(v);
      return {
        title: `Measure spread around the mean of ${m.vals.join(', ')}`,
        prompt: `Balance {given:${m.vals.join(', ')}} at mean {stays:${m.mean}}, then average the squared distances from ${m.mean}.`,
        sayBack: 'Standard deviation is the typical distance of the data from its mean balance point.',
        renderDiagram(pose) {
          const i = pose.stepIndex;
          return drawStaircase({
            banner: i === 0
              ? `MEAN BALANCE POINT = ${m.mean}`
              : `VARIANCE = ${m.variance}, STANDARD DEVIATION = √${m.variance} ≈ ${m.sd.toFixed(2)}`,
            maxVal: m.maxVal,
            bars: m.vals.map(val => ({
              value: val,
              topLabel: i === 0 ? String(val) : `(${val - m.mean})²=${(val - m.mean) ** 2}`,
              bottomLabel: `x=${val}`,
              role: Math.abs(val - m.mean) > 2 ? 'moves' : 'given',
              active: i >= 1,
            })),
          }, pose);
        },
        steps: [
          {
            id: 'ms1',
            label: 'Find the mean balance point',
            math: `\\frac{${m.vals.join(' + ')}}{${m.vals.length}} = {stays:${m.mean}}`,
            reason: `Distances below ${m.mean} balance distances above ${m.mean} around the fulcrum.`,
            caption: `The mean balance point sits right at {stays:${m.mean}}.`,
          },
          {
            id: 'ms2',
            label: 'Average the squared gaps, then take the root',
            kind: 'answer',
            math: `\\text{Var} = \\frac{${m.sqDiffs.join(' + ')}}{${m.vals.length}} = {given:${m.variance}}  ->  \\text{SD} = \\sqrt{${m.variance}} ≈ {proven:${m.sd.toFixed(2)}}`,
            reason: 'Squaring keeps gaps positive; the square root returns to original units.',
            caption: `Average squared gap is {given:${m.variance}}, giving standard deviation {proven:√${m.variance} ≈ ${m.sd.toFixed(2)}}.`,
          },
        ],
      };
    },
    3,
  ),
];
