export function searchWidgets(catalog, query) {
  const terms = query.trim().toLowerCase().split(/\s+/);
  return Object.entries(catalog).filter(([type, spec]) => {
    const text = [type, spec.title, spec.description, spec.source].join(' ').toLowerCase();
    return terms.every(term => text.includes(term));
  });
}
