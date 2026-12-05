// Bundled native entry point for host API 1. The host renders the returned label.
(() => {
  const formatters = new Map();
  const hours = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
  const phrases = ['', 'five past', 'ten past', 'quarter past', 'twenty past', 'twenty-five past',
    'half past', 'twenty-five to', 'twenty to', 'quarter to', 'ten to', 'five to'];

  function words(instant) {
    const rounded = Math.floor((instant.getUTCMinutes() + 2) / 5);
    const hour = hours[(instant.getUTCHours() + (rounded > 6 ? 1 : 0)) % 12];
    return rounded % 12 === 0 ? hour + ' o’clock' : phrases[rounded] + ' ' + hour;
  }

  return function render({ mode, config, locale, data }) {
    // The host resolves the zone at the requested instant, including DST.
    const local = new Date(data.instantMilliseconds + data.utcOffsetSeconds * 1000);
    if (mode === 'Word') return words(local);
    const key = JSON.stringify([locale, config.hour24, config.showSeconds]);
    let formatter = formatters.get(key);
    if (!formatter) {
      const options = { timeZone: 'UTC', hourCycle: config.hour24 ? 'h23' : 'h12',
        hour: config.hour24 ? '2-digit' : 'numeric', minute: '2-digit',
        second: config.showSeconds ? '2-digit' : undefined };
      try {
        formatter = new Intl.DateTimeFormat(locale, options);
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        formatter = new Intl.DateTimeFormat(undefined, options);
      }
      if (formatters.size >= 32) formatters.clear();
      formatters.set(key, formatter);
    }
    return formatter.format(local);
  };
})()
