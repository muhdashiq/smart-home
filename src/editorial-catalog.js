// The published handoff catalog includes widgets planned for later releases.
export const editorialCatalog = [
  { category: "Time and date", kids: true, items: [
    {"name": "Clock","description": "Time in four styles, with cities","sizes": "S–F","phase": "v1","type": "clock"},
    {"name": "World clock","description": "Up to 6 cities, day or night","sizes": "M W L","phase": "v1","type": "clock"},
    {"name": "Countdown","description": "Days until holidays and trips","sizes": "S M W","phase": "v1","type": "countdown"},
    {"name": "Timers","description": "Kitchen and focus timers","sizes": "S M XL F","phase": "v1","type": "timer"},
    {"name": "Sun and moon","description": "Sunrise, sunset, moon phase","sizes": "S M W","phase": "v1","type": "sunmoon"},
  ] },
  { category: "Calendar and planning", kids: true, items: [
    {"name": "Calendar","description": "Date, month or schedule","sizes": "S–F","phase": "v1","type": "calendar"},
    {"name": "Birthdays","description": "Upcoming birthdays","sizes": "S M L","phase": "v1","type": "birthdays"},
    {"name": "Meal plan","description": "Dinners and who cooks","sizes": "M L XL","phase": "v1","type": "mealplan"},
    {"name": "Bin day","description": "Next collection and bin","sizes": "S M","phase": "v1","type": "binday"},
    {"name": "Family availability","description": "Who is busy or free now","sizes": "M W","phase": "2","type": null},
  ] },
  { category: "Lists and tasks", kids: true, items: [
    {"name": "Lists","description": "To-do, shopping, simple, chores","sizes": "S–F","phase": "v1","type": "list"},
    {"name": "Chores and rewards","description": "Chores with points per child","sizes": "M L XL","phase": "v1","type": "chores"},
    {"name": "Note board","description": "Typed or handwritten notes","sizes": "S M W L","phase": "v1","type": "note"},
    {"name": "Habit tracker","description": "Daily streaks","sizes": "S M L","phase": "2","type": null},
  ] },
  { category: "Family and home", kids: true, items: [
    {"name": "Guest Wi-Fi","description": "QR code to join the network","sizes": "S M","phase": "v1","type": "guestwifi"},
    {"name": "Routines","description": "Morning or bedtime steps","sizes": "L XL","phase": "v1","type": "routines"},
    {"name": "Who’s home","description": "Family at home, opt-in","sizes": "S M W","phase": "2","type": null},
    {"name": "Parcels","description": "Deliveries expected today","sizes": "M W","phase": "2","type": null},
  ] },
  { category: "Kids and school", kids: true, items: [
    {"name": "Word of the day","description": "Word, meaning, example","sizes": "S M W","phase": "v1","type": "word"},
    {"name": "School timetable","description": "Today’s lessons per child","sizes": "L XL","phase": "2","type": null},
    {"name": "Homework","description": "What’s due and when","sizes": "M L","phase": "2","type": null},
    {"name": "Reading log","description": "Minutes read, books finished","sizes": "M L","phase": "2","type": null},
  ] },
  { category: "Food and kitchen", kids: true, items: [
    {"name": "Cooking mode","description": "Recipe steps with timers","sizes": "L XL F","phase": "2","type": null},
    {"name": "Pantry and use-by","description": "Food to use soon","sizes": "M L","phase": "2","type": null},
  ] },
  { category: "Weather and outdoors", kids: true, items: [
    {"name": "Weather","description": "Now, hourly, 7 days","sizes": "S–F","phase": "v1","type": "current"},
    {"name": "Rain radar","description": "Animated rain map","sizes": "L XL F","phase": "2","type": null},
    {"name": "Air, pollen and UV","description": "Air quality, pollen, UV","sizes": "S M","phase": "2","type": null},
  ] },
  { category: "Travel and commute", kids: true, items: [
    {"name": "Transit departures","description": "Next buses and trains","sizes": "M W L","phase": "2","type": null},
    {"name": "Commute time","description": "Drive or cycle time","sizes": "S M W","phase": "2","type": null},
    {"name": "Flight tracker","description": "A family member’s flight","sizes": "M W","phase": "3","type": null},
    {"name": "Car and EV","description": "Charge, range, ready-by","sizes": "S M","phase": "3","type": null},
  ] },
  { category: "Health and wellbeing", kids: true, items: [
    {"name": "Breathe","description": "Guided breathing animation","sizes": "M F","phase": "v1","type": "breathe"},
    {"name": "Water intake","description": "Glasses today per person","sizes": "S M","phase": "2","type": null},
    {"name": "Medication reminders","description": "Taken or due, never named","sizes": "S M","phase": "2","type": null},
    {"name": "Family activity","description": "Steps or active minutes","sizes": "M L","phase": "3","type": null},
  ] },
  { category: "Money and bills", kids: false, items: [
    {"name": "Bills due","description": "Upcoming bills, no bank link","sizes": "M L","phase": "2","type": null},
    {"name": "Savings goal","description": "Progress to a family goal","sizes": "S M W","phase": "2","type": null},
    {"name": "Pocket money","description": "Children’s balances","sizes": "S M","phase": "3","type": null},
  ] },
  { category: "Smart home and energy", kids: true, items: [
    {"name": "Home status","description": "Lights, locks, doors","sizes": "S M L","phase": "2","type": null},
    {"name": "Thermostat","description": "Indoor and target temperature","sizes": "S M","phase": "2","type": null},
    {"name": "Energy and solar","description": "Use, solar, cheapest hours","sizes": "M W L","phase": "2","type": null},
    {"name": "Appliances","description": "Washer and dryer finish times","sizes": "S M","phase": "3","type": null},
    {"name": "Doorbell snapshot","description": "Last ring as a still image","sizes": "M L","phase": "3","type": null},
  ] },
  { category: "Media and entertainment", kids: false, items: [
    {"name": "Now playing","description": "What’s playing in the house","sizes": "M W","phase": "2","type": null},
    {"name": "What’s on tonight","description": "TV guide picks","sizes": "M L","phase": "3","type": null},
    {"name": "Movie night","description": "Watchlist with a family vote","sizes": "L XL","phase": "3","type": null},
  ] },
  { category: "Photos and memories", kids: true, items: [
    {"name": "Photo frame","description": "Album slideshow","sizes": "S–F","phase": "v1","type": "photos"},
    {"name": "Kids’ art wall","description": "Drawings as a collage","sizes": "L XL F","phase": "v1","type": "artwall"},
    {"name": "On this day","description": "Photos from past years","sizes": "M L","phase": "2","type": null},
  ] },
  { category: "News and sport", kids: false, items: [
    {"name": "Headlines","description": "Top stories from chosen sources","sizes": "W L","phase": "2","type": null},
    {"name": "Sports scores","description": "Favourite teams, live","sizes": "S M W","phase": "2","type": null},
    {"name": "Local events","description": "What’s on nearby","sizes": "M L","phase": "3","type": null},
  ] },
  { category: "Learning and fun", kids: true, items: [
    {"name": "Quote or fact of the day","description": "A short quote or fact","sizes": "S M W","phase": "v1","type": "dailyfact"},
    {"name": "Daily puzzle","description": "Riddle, answer at 6 PM","sizes": "M W","phase": "2","type": null},
    {"name": "Language practice","description": "Phrase of the day","sizes": "S M","phase": "2","type": null},
    {"name": "Night sky","description": "Space station passes, planets","sizes": "M L","phase": "3","type": null},
  ] },
  { category: "Faith and culture", kids: true, items: [
    {"name": "Prayer times","description": "Today’s times, next highlighted","sizes": "S M W","phase": "v1","type": "prayers"},
    {"name": "Festival countdowns","description": "Diwali, Eid, Christmas, Lunar New Year","sizes": "S M F","phase": "v1","type": "festivals"},
    {"name": "Religious calendars","description": "Hijri, Hebrew or Hindu date","sizes": "S M L","phase": "2","type": null},
  ] },
  { category: "Pets and plants", kids: true, items: [
    {"name": "Pet care","description": "Fed and walked, vet dates","sizes": "S M","phase": "2","type": null},
    {"name": "Plant care","description": "Watering schedule","sizes": "S M","phase": "2","type": null},
  ] },
  { category: "Seasonal and celebrations", kids: true, items: [
    {"name": "Advent calendar","description": "A door to open each day","sizes": "L XL","phase": "2","type": null},
    {"name": "Birthday mode","description": "Full-screen celebration","sizes": "F","phase": "2","type": null},
    {"name": "Seasonal scenes","description": "Slow ambient art","sizes": "F","phase": "2","type": null},
  ] },
];
