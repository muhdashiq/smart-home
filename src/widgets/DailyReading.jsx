import React from 'react';
import { householdDate } from '../household';
import { dateNumber } from './calendar-days';

const vocabulary = [
  ['Glide','Move smoothly.','The skater glides across the ice.'],
  ['Glimpse','A quick look.','We caught a glimpse of the moon.'],
  ['Shelter','A place that protects.','The porch gave us shelter from the rain.'],
  ['Ripple','A small wave.','A leaf made a ripple in the pond.'],
  ['Observe','Watch closely.','Observe how the shadow moves.'],
  ['Gather','Bring together.','We gather leaves in a basket.'],
  ['Wander','Travel without a fixed route.','We wander along the path.'],
  ['Patient','Able to wait calmly.','The patient heron stood beside the water.'],
  ['Woven','Made of threads crossing each other.','The woven blanket felt warm.'],
  ['Dappled','Marked by patches of light or colour.','Sunlight dappled the forest floor.'],
  ['Unfurl','Open from a rolled shape.','Watch the fern unfurl its leaf.'],
  ['Notice','Become aware of something.','Did you notice the new buds?'],
  ['Mend','Repair something.','We mend the torn pocket together.'],
  ['Perch','A resting place above the ground.','The branch makes a good perch.'],
];
const facts = [
  'A triangle has three sides and three angles.', 'In an hour, the minute hand travels once around a clock.',
  'An octagon has eight sides.', 'A cube has six square faces.', 'A palindrome reads the same forwards and backwards.',
  'One kilometre equals one thousand metres.', 'The Earth rotates on its axis.', 'An equilateral triangle has three equal sides.',
  'A leap year has 366 days.', 'An ice cube floats in liquid water.', 'The Moon reflects sunlight.',
  'A dozen is a group of twelve.', 'A square has four lines of symmetry.', 'A prism can separate white light into colours.',
];
export default function DailyReading({ widget, settings, now, timeZone }) {
  const day = dateNumber(householdDate(timeZone,now));
  const atDay = arr => arr[((day%arr.length)+arr.length)%arr.length];
  if (widget.type==='word') {
    const [word,meaning,example] = atDay(vocabulary);
    return <section className="panel board-widget"><h2>Word of the day</h2><strong>{word}</strong><p>{meaning}</p>{widget.size!=='S' && <small>{example}</small>}</section>;
  }
  const custom = settings.mode==='Household quotes';
  const entries = custom ? settings.quotes.split('\n').map(line=>line.trim()).filter(Boolean) : facts;
  return <section className="panel board-widget"><h2>{custom?'Daily quote':'Daily fact'}</h2>
    <p>{entries.length ? atDay(entries) : 'Add your quotations in board settings.'}</p></section>;
}
