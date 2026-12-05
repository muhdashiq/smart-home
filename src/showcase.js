import { defaultScreen } from './display-settings';

export const showcaseNow = new Date('2026-12-05T09:41:12Z');
export const showcaseLocation = { name: 'London', latitude: 51.5072, longitude: -0.1276, timezone: 'Europe/London' };

const people = [
  ['sam', 'Sam', '#2458c6'], ['priya', 'Priya', '#b8432a'], ['leo', 'Leo', '#157a42'], ['maya', 'Maya', '#7047d6'],
].map(([id,name,color]) => ({id,name,color}));

function event(day, time, title, personId, location = '', description) {
  return { id: 'sample-' + day + '-' + time, title, personId, location, description, startAt: '2026-12-' + day + 'T' + time + ':00Z' };
}
const events = [
  event('05','08:00','Parkrun','leo','','Leo and Sam · done'),
  event('05','10:30','Dentist check-up','maya','High St clinic'),
  event('05','13:00','Lunch with Nana','priya'), event('05','16:15','Football practice','leo','bring boots'),
  event('05','19:00','Family movie night',''), event('06','09:00','Farmers market','sam'),
  event('06','11:00','Swim lesson','maya','Leisure centre'), event('06','14:30','Birthday party','leo','Ella turns 8'),
  event('06','18:00','Dinner with neighbours',''),
  ...['09','12','18','24','25','31'].map(day => event(day,'18:00','Family time','')),
];
const finished = '2026-12-05T08:00:00Z';
const shopping = [
  ['Oat milk','2'],['Sourdough loaf','1'],['Bananas','6'],['Washing-up liquid',''],['Cheddar','400 g'],['Eggs','12'],['Coffee beans',''],
].map(([title,quantity], index) => ({id:'grocery-'+index,title,quantity,completedAt:index > 4 ? finished : null, personId:index % 2 ? 'priya' : 'sam'}));
const sharedItems = [
  ['Take out recycling','Every Monday','leo'],['Water the plants','Every Wednesday','maya'],['Hoover upstairs','Saturday','sam'],
  ['Clean the bathroom','Saturday','priya'],['Change bed sheets','Sunday','maya'],['Walk the dog','Daily, 6 PM','leo'],
  ['Meal plan for next week','Sunday','priya'],['Wash the car','Sunday','sam'],
].map(([title,schedule,personId], index) => ({id:'chore-'+index,title,schedule,personId,listTitle:'Chores',listId:'chores',completedAt:index < 3 ? finished : null}));

export const showcaseBoard = {
  showcase: true, revision: 0, people, events, shopping, sharedItems, tasks: [], photos: [],
  screen: { ...defaultScreen, name:'Home', timeZone:'Europe/London', location:showcaseLocation, views:['family','tasks','today'], seconds:60 },
  weather: {
    timeZone:'Europe/London', current:{ temperature:8,code:2,isDay:true }, source:'Nimbus',
    outlook:'Light rain at 4 PM', shortOutlook:'Rain at 4 PM',
    days:[{high:10,low:4,sunrise:Date.parse('2026-12-05T07:52:00Z') / 1000,sunset:Date.parse('2026-12-05T15:53:00Z') / 1000}],
  },
};
