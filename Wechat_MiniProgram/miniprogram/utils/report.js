const mealLabels = { breakfast: '早餐', lunch: '午餐', dinner: '晚餐', snack: '加餐' };
const colors = ['#427558', '#a1b58b', '#d7aa64', '#d48a6d', '#8aa4b5', '#ac91af'];
const number = value => Number.isFinite(Number(value)) ? Math.round(Number(value) * 10) / 10 : 0;
const pad = value => String(value).padStart(2, '0');
function dateLabel(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '时间未知';
  return `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
function presentReport(report, baseUrl) {
  if (!report) return null;
  const total = report.total || {};
  const energy = Number(total.protein_g || 0) * 4 + Number(total.fat_g || 0) * 9 + Number(total.carbs_g || 0) * 4;
  return Object.assign({}, report, {
    title: (report.foods || []).map(food => food.name).join(' · ') || '一餐记录',
    dateLabel: dateLabel(report.created_at), mealLabel: mealLabels[report.meal_type] || '餐食',
    weightLabel: number(report.weight_g), calories: number(total.calories_kcal),
    image: require('./api').imageUrl(report, baseUrl),
    macros: [
      { name: '蛋白质', value: number(total.protein_g), color: '#427558', percent: energy ? number(Number(total.protein_g) * 4 / energy * 100) : 0 },
      { name: '碳水', value: number(total.carbs_g), color: '#d7aa64', percent: energy ? number(Number(total.carbs_g) * 4 / energy * 100) : 0 },
      { name: '脂肪', value: number(total.fat_g), color: '#d48a6d', percent: energy ? number(Number(total.fat_g) * 9 / energy * 100) : 0 },
    ],
    foods: (report.foods || []).map((food, index) => Object.assign({}, food, {
      key: 'food_' + index,
      color: colors[index % colors.length], percent: number(food.ratio * 100),
      weight_g: number(food.weight_g), calories_kcal: number(food.calories_kcal),
      protein_g: number(food.protein_g), carbs_g: number(food.carbs_g), fat_g: number(food.fat_g),
    })),
  });
}
function todaySummary(reports) {
  const today = new Date().toDateString();
  const meals = reports.filter(report => new Date(report.created_at).toDateString() === today);
  return { count: meals.length, calories: number(meals.reduce((sum, meal) => sum + Number((meal.total || {}).calories_kcal || 0), 0)) };
}
module.exports = { number, dateLabel, presentReport, todaySummary, mealLabels };
