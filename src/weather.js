export function requestJson(url) {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('GET', url);
    request.timeout = 10000;
    request.onload = () => {
      if (request.status < 200 || request.status >= 300) {
        reject(new Error('The request did not succeed.'));
        return;
      }
      try {
        resolve(JSON.parse(request.responseText));
      } catch (error) {
        reject(error);
      }
    };
    request.onerror = request.ontimeout = () => reject(new Error('Could not connect.'));
    request.send();
  });
}

export function getWeather(location) {
  const url = 'https://api.open-meteo.com/v1/forecast'
    + '?latitude=' + encodeURIComponent(location.latitude)
    + '&longitude=' + encodeURIComponent(location.longitude)
    + '&current=temperature_2m,apparent_temperature,weather_code,is_day'
    + '&hourly=temperature_2m,weather_code,precipitation_probability,is_day'
    + '&daily=temperature_2m_max,temperature_2m_min,weather_code,sunrise,sunset'
    + '&timeformat=unixtime&timezone=auto&forecast_days=7';
  return requestJson(url).then((data) => {
    if (!data.current || !data.hourly || !data.daily || !data.timezone) {
      throw new Error('Forecast data is missing.');
    }
    return {
      timeZone: data.timezone,
      current: {
        temperature: data.current.temperature_2m,
        feelsLike: data.current.apparent_temperature,
        code: data.current.weather_code,
        isDay: Boolean(data.current.is_day),
      },
      hours: data.hourly.time.map((time, index) => ({
        time,
        temperature: data.hourly.temperature_2m[index],
        code: data.hourly.weather_code[index],
        rain: data.hourly.precipitation_probability[index],
        isDay: Boolean(data.hourly.is_day[index]),
      })),
      days: data.daily.time.map((time, index) => ({
        time,
        high: data.daily.temperature_2m_max[index],
        low: data.daily.temperature_2m_min[index],
        sunrise: data.daily.sunrise?.[index],
        sunset: data.daily.sunset?.[index],
        code: data.daily.weather_code[index],
      })),
    };
  });
}

export function findCities(query) {
  const url = 'https://geocoding-api.open-meteo.com/v1/search?count=6&name=' + encodeURIComponent(query);
  return requestJson(url).then((data) => (data.results || []).map((result) => ({
    id: result.id,
    name: result.name,
    region: [result.admin1, result.country].filter(Boolean).join(', '),
    latitude: result.latitude,
    longitude: result.longitude,
    timezone: result.timezone,
  })));
}

export function describeWeather(code, isDay = true) {
  if (code === 0) return [isDay ? 'Clear skies' : 'Clear night', isDay ? 'sun' : 'moon'];
  if (code === 1 || code === 2) return ['Partly cloudy', isDay ? 'partly' : 'cloud'];
  if (code === 3) return ['Overcast', 'cloud'];
  if (code === 45 || code === 48) return ['Fog', 'fog'];
  if ([71, 73, 75, 77, 85, 86].includes(code)) return ['Snow', 'snow'];
  if (code >= 95) return ['Thunderstorms', 'storm'];
  if (code >= 51 && code <= 82) return [code < 60 ? 'Drizzle' : 'Rain', 'rain'];
  return ['Conditions unavailable', 'unknown'];
}

export function sampleWeather(now) {
  const firstHour = Math.ceil(now.getTime() / 3600000) * 3600;
  return {
    timeZone: 'Asia/Kolkata',
    current: { temperature: 26, feelsLike: 28, code: 2, isDay: true },
    hours: [1, 2, 3, 61].map((code, index) => ({
      time: firstHour + index * 3600,
      temperature: [27, 26, 25, 24][index],
      code,
      rain: [0, 10, 20, 55][index],
      isDay: true,
    })),
    days: [2, 61, 3, 1].map((code, index) => ({
      time: Math.floor(now.getTime() / 86400000) * 86400 + index * 86400,
      high: [29, 28, 27, 29][index],
      low: [20, 21, 20, 19][index],
      code,
    })),
  };
}

export function displayTemperature(celsius, unit) {
  if (!Number.isFinite(celsius)) return '—';
  return Math.round(unit === 'F' ? celsius * 9 / 5 + 32 : celsius) + '°';
}
