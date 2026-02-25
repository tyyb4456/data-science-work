export const WATER_PARAMETERS = [
  {
    name: 'ph',
    label: 'pH Level',
    min: 0,
    max: 14,
    step: 0.01,
    unit: '',
    description: 'Measure of acidity/alkalinity (Neutral: 6.5-8.5)',
    icon: '🧪'
  },
  {
    name: 'hardness',
    label: 'Hardness',
    min: 0,
    max: 500,
    step: 0.01,
    unit: 'mg/L',
    description: 'Calcium and magnesium content',
    icon: '💎'
  },
  {
    name: 'solids',
    label: 'Total Dissolved Solids',
    min: 0,
    max: 50000,
    step: 0.01,
    unit: 'ppm',
    description: 'Total minerals, salts, and metals dissolved',
    icon: '🌊'
  },
  {
    name: 'chloramines',
    label: 'Chloramines',
    min: 0,
    max: 15,
    step: 0.01,
    unit: 'mg/L',
    description: 'Disinfectant used in water treatment',
    icon: '💧'
  },
  {
    name: 'sulfate',
    label: 'Sulfate',
    min: 0,
    max: 500,
    step: 0.01,
    unit: 'mg/L',
    description: 'Naturally occurring substance',
    icon: '⚗️'
  },
  {
    name: 'conductivity',
    label: 'Conductivity',
    min: 0,
    max: 1000,
    step: 0.01,
    unit: 'μS/cm',
    description: 'Ability to conduct electricity',
    icon: '⚡'
  },
  {
    name: 'organic_carbon',
    label: 'Organic Carbon',
    min: 0,
    max: 30,
    step: 0.01,
    unit: 'mg/L',
    description: 'Amount of organic matter',
    icon: '🌿'
  },
  {
    name: 'trihalomethanes',
    label: 'Trihalomethanes',
    min: 0,
    max: 150,
    step: 0.01,
    unit: 'μg/L',
    description: 'Disinfection byproducts',
    icon: '🧬'
  },
  {
    name: 'turbidity',
    label: 'Turbidity',
    min: 0,
    max: 10,
    step: 0.01,
    unit: 'NTU',
    description: 'Cloudiness or haziness',
    icon: '☁️'
  }
];

export const SAMPLE_PRESETS = {
  not_potable: {
    name: 'Not Potable Sample',
    description: 'High-confidence unsafe water (90.28%)',
    data: {
      ph: 5.58,
      hardness: 188.31,
      solids: 28748.69,
      chloramines: 7.54,
      sulfate: 326.68,
      conductivity: 280.47,
      organic_carbon: 8.40,
      trihalomethanes: 54.92,
      turbidity: 2.56
    }
  },
  potable: {
    name: 'Potable Sample',
    description: 'High-confidence safe water (91.32%)',
    data: {
      ph: 6.80,
      hardness: 242.01,
      solids: 39143.40,
      chloramines: 9.50,
      sulfate: 187.17,
      conductivity: 376.46,
      organic_carbon: 11.43,
      trihalomethanes: 73.78,
      turbidity: 3.85
    }
  },
  borderline: {
    name: 'Borderline Sample',
    description: 'Uncertain prediction (58.42%)',
    data: {
      ph: 7.08,
      hardness: 118.99,
      solids: 14285.58,
      chloramines: 7.80,
      sulfate: 268.65,
      conductivity: 389.38,
      organic_carbon: 12.71,
      trihalomethanes: 53.93,
      turbidity: 3.60
    }
  }
};