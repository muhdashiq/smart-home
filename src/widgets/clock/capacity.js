export function maxCities(size) {
  if (['W', 'wide', 'F', 'full'].includes(size)) return 6;
  return size === 'S' ? 0 : 3;
}

export function citiesFitSize(settings, size) {
  // Profiles using the original single-city field remain valid at every legacy size.
  return settings?.cities === undefined || (Array.isArray(settings.cities) && settings.cities.length <= maxCities(size));
}
