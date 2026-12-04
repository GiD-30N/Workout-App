import { metricIssue } from './tests.js'

// Difficulty ladders: each core movement goes from easiest to hardest.
// Your Day 0 test picks your starting step; logged reps move you up or down.
// reps = target range for that step (sets come from the phase); per = 'side' | 'leg'
// hold = seconds per phase [P1, P2, P3] for timed steps.

const T = (tests, id) => {
  const v = tests?.[id]
  if (v == null || v === '' || metricIssue(id, v)) return null
  const n = parseFloat(String(v).replace(',', '.'))
  return Number.isNaN(n) ? null : n
}
// index of the first threshold the value is below (0 … thresholds.length)
const step = (v, thresholds) => thresholds.findIndex((t) => v < t) === -1 ? thresholds.length : thresholds.findIndex((t) => v < t)

export const LADDERS = {
  push: {
    label: 'Push-up', test: 'pushups', testLabel: 'push-ups',
    steps: [
      { name: 'Incline push-up (hands on a table)', reps: [8, 15] },
      { name: 'Knee push-up', reps: [8, 15] },
      { name: 'Push-up', reps: [8, 15] },
      { name: 'Deficit push-up (hands on two chairs)', reps: [6, 12] },
      { name: 'Decline push-up (feet on bed)', reps: [6, 12] },
      { name: 'Archer push-up', reps: [4, 8], per: 'side' },
    ],
    start: (t) => step(T(t, 'pushups'), [5, 12, 25, 35, 45]),
    fallback: 2,
  },
  pike: {
    label: 'Pike push-up', test: 'pushups', testLabel: 'push-ups',
    steps: [
      { name: 'Incline pike push-up (hands on a chair)', reps: [6, 12] },
      { name: 'Pike push-up', reps: [6, 10] },
      { name: 'Feet-elevated pike push-up', reps: [6, 10] },
      { name: 'Wall handstand push-up negatives (5 s lowering)', reps: [3, 5] },
    ],
    start: (t) => step(T(t, 'pushups'), [8, 22, 40]),
    fallback: 1,
  },
  dips: {
    label: 'Chair dips', test: 'pushups', testLabel: 'push-ups',
    steps: [
      { name: 'Chair dips, knees bent', reps: [8, 12] },
      { name: 'Chair dips, legs straight', reps: [10, 15] },
      { name: 'Chair dips, feet elevated', reps: [8, 12] },
    ],
    start: (t) => step(T(t, 'pushups'), [15, 30]),
    fallback: 0,
  },
  diamond: {
    label: 'Diamond push-up', test: 'pushups', testLabel: 'push-ups',
    steps: [
      { name: 'Diamond push-up on knees', reps: [6, 10] },
      { name: 'Diamond push-up', reps: [8, 12] },
      { name: 'Diamond push-up, tempo 3-1-1', reps: [8, 12] },
    ],
    start: (t) => step(T(t, 'pushups'), [15, 30]),
    fallback: 0,
  },
  row: {
    label: 'Table row', test: 'rows', testLabel: 'table rows',
    steps: [
      { name: 'Table row, knees bent', reps: [6, 10] },
      { name: 'Table row, legs straight', reps: [8, 12] },
      { name: 'Table row, feet elevated', reps: [8, 12] },
      { name: 'One-arm assisted table row', reps: [5, 8], per: 'side' },
    ],
    start: (t) => step(T(t, 'rows'), [8, 15, 22]),
    fallback: 0,
  },
  squat: {
    label: 'Squat', test: 'squats', testLabel: 'squats',
    steps: [
      { name: 'Box squat (sit back to a chair)', reps: [10, 15] },
      { name: 'Tempo squat', reps: [12, 20] },
      { name: '1.5-rep squat', reps: [10, 15] },
      { name: 'Shrimp squat or assisted pistol', reps: [5, 8], per: 'leg' },
    ],
    start: (t) => step(T(t, 'squats'), [20, 40, 70]),
    fallback: 1,
  },
  split: {
    label: 'Split squat', test: 'squats', testLabel: 'squats',
    steps: [
      { name: 'Split squat (hand on a wall)', reps: [8, 12], per: 'leg' },
      { name: 'Split squat', reps: [8, 12], per: 'leg' },
      { name: 'Bulgarian split squat', reps: [8, 12], per: 'leg' },
      { name: 'Deficit Bulgarian split squat', reps: [8, 12], per: 'leg' },
    ],
    start: (t) => {
      const b = T(t, 'bulgarian')
      if (b != null) return step(b, [1, 6, 15])
      return step(T(t, 'squats'), [20, 40])
    },
    fallback: 1,
  },
  bridge: {
    label: 'Glute bridge', test: 'squats', testLabel: 'squats',
    steps: [
      { name: 'Glute bridge, 2 s squeeze', reps: [12, 15] },
      { name: 'Single-leg glute bridge', reps: [10, 12], per: 'leg' },
      { name: 'Single-leg hip thrust (shoulders on sofa)', reps: [10, 12], per: 'leg' },
    ],
    start: (t) => step(T(t, 'squats'), [45, 70]),
    fallback: 0,
  },
  nordic: {
    label: 'Nordic curl', test: 'squats', testLabel: 'squats',
    steps: [
      { name: 'Nordic negatives, part range', reps: [3, 5] },
      { name: 'Nordic curl negatives', reps: [4, 6] },
      { name: 'Nordic curl, 5 s lowering', reps: [6, 8] },
    ],
    // hamstrings tear easily when new to Nordics — everyone starts low
    start: (t) => (T(t, 'squats') != null && T(t, 'squats') >= 40 ? 1 : 0),
    fallback: 1,
  },
  plank: {
    label: 'Plank', test: 'plank', testLabel: 's plank',
    steps: [
      { name: 'Plank on knees', hold: [30, 40, 45] },
      { name: 'Plank', hold: [40, 50, 60] },
      { name: 'Long-lever plank', hold: [30, 45, 50] },
      { name: 'RKC plank (max tension)', hold: [20, 25, 30] },
    ],
    start: (t) => step(T(t, 'plank'), [20, 60, 120]),
    fallback: 1,
  },
  abs: {
    label: 'Abs', test: 'plank', testLabel: 's plank',
    steps: [
      { name: 'Dead bug', reps: [8, 10], per: 'side' },
      { name: 'Hollow hold', hold: [20, 25, 30] },
      { name: 'Hollow rocks', reps: [15, 20] },
    ],
    start: (t) => step(T(t, 'plank'), [45, 90]),
    fallback: 0,
  },
  legraise: {
    label: 'Leg raise', test: 'plank', testLabel: 's plank',
    steps: [
      { name: 'Lying leg raise, knees bent', reps: [8, 12] },
      { name: 'Lying leg raise', reps: [8, 12] },
      { name: 'Slow leg raise (3 s down)', reps: [10, 15] },
      { name: 'V-up', reps: [10, 12] },
    ],
    start: (t) => step(T(t, 'plank'), [30, 60, 100]),
    fallback: 1,
  },
}

// Starting step from a Day 0 test (or null if that test wasn't done)
export function startStep(ladderId, tests) {
  const l = LADDERS[ladderId]
  const v = T(tests, l.test)
  if (v == null && !(ladderId === 'split' && T(tests, 'bulgarian') != null)) return null
  return Math.max(0, Math.min(l.steps.length - 1, l.start(tests)))
}

export const testValue = (ladderId, tests) => T(tests, LADDERS[ladderId].test)
