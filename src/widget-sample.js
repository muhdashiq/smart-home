export const sample = {
  now: new Date('2026-12-05T08:30:00Z'), timeZone: 'UTC', clockFormat: '24', demo: true,
  location: { name: 'Sample city', latitude: 0, longitude: 0 },
  board: { people: [{ id: 'sample', name: 'Alex' }],
    events: [{ id: 'sample-event', title: 'Lunch together', startAt: '2026-12-05T12:00:00Z', personId: 'sample' }],
    sharedItems: [{ id: 'sample-item', title: 'Fresh bread', listTitle: 'Groceries', listId: 'groceries' }],
    tasks: [{ id: 'task-1', title: 'Water the plants', personId: 'sample', due: '2026-12-05' }],
    photos: [{ id: 'photo-1', image: '/icon-192.png', caption: 'Sample photo' }] },
};
