// EXPO_PUBLIC variables are compiled into a distributable. Validate the
// public-key shape before Metro can embed a mistakenly supplied server key.
module.exports = ({ config }) => {
  for (const region of ['EU', 'US']) {
    const field = 'EXPO_PUBLIC_' + region + '_PUBLISHABLE_KEY';
    const key = process.env[field];
    if (key && !key.startsWith('sb_publishable_')) {
      throw new Error(field + ' must be the regional publishable key.');
    }
  }
  return config;
};
