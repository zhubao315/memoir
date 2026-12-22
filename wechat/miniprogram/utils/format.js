function shortDate(value) {
  if (!value) return '';
  return String(value).slice(0, 10);
}

const MOODS = ['neutral', 'joyful', 'grateful', 'reflective', 'nostalgic'];
const MOOD_LABELS = ['平静', '喜悦', '感恩', '沉思', '怀念'];

function moodLabel(mood) {
  const i = MOODS.indexOf(mood);
  return i >= 0 ? MOOD_LABELS[i] : (mood || '未标注');
}

module.exports = { shortDate, moodLabel, MOODS, MOOD_LABELS };
