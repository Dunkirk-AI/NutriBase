// Demonstration only: never submitted to /analyze or mixed into stored reports.
module.exports = {
  id: 'example_balanced_bowl', created_at: '', weight_g: 350, meal_type: 'lunch', estimated: true,
  note: '示例餐盘：鸡胸肉、糙米饭与西兰花。所有数值仅用于演示报告结构。',
  foods: [
    { name: '香煎鸡胸肉', ratio: 0.4, weight_g: 140, calories_kcal: 231, protein_g: 43.4, fat_g: 5, carbs_g: 0 },
    { name: '糙米饭', ratio: 0.35, weight_g: 122.5, calories_kcal: 150.7, protein_g: 3.3, fat_g: 1.2, carbs_g: 31.4 },
    { name: '清蒸西兰花', ratio: 0.25, weight_g: 87.5, calories_kcal: 30.6, protein_g: 2.1, fat_g: 0.4, carbs_g: 6.3 },
  ],
  total: { calories_kcal: 412.3, protein_g: 48.8, fat_g: 6.6, carbs_g: 37.7 },
};
