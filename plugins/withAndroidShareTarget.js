const { withAndroidManifest } = require('expo/config-plugins');

function hasShareFilter(activity, action, mimeType) {
  const filters = activity['intent-filter'] || [];
  return filters.some((filter) => {
    const actions = filter.action || [];
    const data = filter.data || [];
    const hasAction = actions.some((a) => a.$?.['android:name'] === action);
    const hasMime = data.some((d) => d.$?.['android:mimeType'] === mimeType);
    return hasAction && hasMime;
  });
}

function addShareFilter(activity, action, mimeTypes) {
  if (!activity['intent-filter']) {
    activity['intent-filter'] = [];
  }

  for (const mimeType of mimeTypes) {
    if (hasShareFilter(activity, action, mimeType)) {
      continue;
    }
    activity['intent-filter'].push({
      action: [{ $: { 'android:name': action } }],
      category: [{ $: { 'android:name': 'android.intent.category.DEFAULT' } }],
      data: [{ $: { 'android:mimeType': mimeType } }],
    });
  }
}

module.exports = function withAndroidShareTarget(config) {
  return withAndroidManifest(config, (cfg) => {
    const application = cfg.modResults.manifest.application?.[0];
    if (!application) {
      return cfg;
    }

    const activities = application.activity || [];
    const mainActivity = activities.find(
      (activity) => activity.$?.['android:name'] === '.MainActivity'
    );
    if (!mainActivity) {
      return cfg;
    }

    addShareFilter(mainActivity, 'android.intent.action.SEND', [
      'image/*',
      'application/pdf',
      'text/plain',
      'application/octet-stream',
    ]);
    addShareFilter(mainActivity, 'android.intent.action.SEND_MULTIPLE', [
      'image/*',
      'application/pdf',
    ]);

    return cfg;
  });
};
