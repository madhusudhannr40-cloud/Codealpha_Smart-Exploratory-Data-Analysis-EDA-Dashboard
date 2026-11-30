export interface SampleDatasetDescriptor {
  id: string;
  name: string;
  description: string;
  fileName: string;
  csvContent: string;
}

function generateWorkforceCsv(): string {
  const headers = [
    'employee_id',
    'department',
    'role_level',
    'region',
    'years_experience',
    'annual_salary_usd',
    'performance_score',
    'projects_completed',
    'training_hours',
    'remote_ratio',
  ];

  const departments = ['Engineering', 'Product', 'Sales', 'Marketing', 'Operations', 'Finance'];
  const levels = ['Junior', 'Mid', 'Senior', 'Lead', 'Principal'];
  const regions = ['North America', 'Europe', 'Asia Pacific', 'Latin America'];

  // Deterministic pseudo-random generator so the sample dataset is reproducible
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const rows: string[][] = [];

  for (let i = 1; i <= 116; i++) {
    const dept = departments[Math.floor(rand() * departments.length)];
    const levelIdx = Math.min(
      levels.length - 1,
      Math.floor(rand() * 4.5)
    );
    const level = levels[levelIdx];
    const region = regions[Math.floor(rand() * regions.length)];

    const expBase = levelIdx * 3.2 + rand() * 3.5 + 0.5;
    let yearsExp: string = expBase.toFixed(1);

    const deptPremium =
      dept === 'Engineering' ? 18000 : dept === 'Product' ? 14000 : dept === 'Finance' ? 9000 : 0;
    const regionMult =
      region === 'North America' ? 1.15 : region === 'Europe' ? 1.0 : region === 'Asia Pacific' ? 0.92 : 0.82;
    let salaryNum = Math.round(
      (52000 + levelIdx * 24500 + expBase * 3400 + deptPremium + (rand() - 0.5) * 14000) *
        regionMult
    );

    let perfScoreNum = Number((3.1 + levelIdx * 0.22 + (rand() - 0.35) * 1.1).toFixed(2));
    perfScoreNum = Math.max(1.5, Math.min(5.0, perfScoreNum));

    let projectsNum = Math.max(
      1,
      Math.round(2 + expBase * 0.8 + perfScoreNum * 1.4 + (rand() - 0.5) * 3)
    );
    let trainingHoursNum = Math.round(14 + (4 - levelIdx) * 6 + rand() * 24);
    const remoteRatioOptions = [0, 25, 50, 75, 100];
    let remoteRatio: string = String(
      remoteRatioOptions[Math.floor(rand() * remoteRatioOptions.length)]
    );

    // Inject realistic outliers
    if (i === 14) salaryNum = 285000;
    if (i === 47) salaryNum = 312000;
    if (i === 83) salaryNum = 294000;
    if (i === 29) projectsNum = 38;
    if (i === 66) trainingHoursNum = 135;
    if (i === 95) perfScoreNum = 1.15;

    let deptStr = dept;
    let regionStr = region;
    let salaryStr = String(salaryNum);
    let perfStr = String(perfScoreNum);
    let projStr = String(projectsNum);
    let trainStr = String(trainingHoursNum);

    // Inject realistic missing values across columns
    if (i % 13 === 0) salaryStr = '';
    if (i % 17 === 0) perfStr = '';
    if (i % 19 === 0) yearsExp = '';
    if (i % 23 === 0) deptStr = '';
    if (i % 29 === 0) regionStr = '';
    if (i % 31 === 0) trainStr = '';
    if (i % 37 === 0) projStr = '';
    if (i % 41 === 0) remoteRatio = '';

    rows.push([
      `EMP-${String(1000 + i)}`,
      deptStr,
      level,
      regionStr,
      yearsExp,
      salaryStr,
      perfStr,
      projStr,
      trainStr,
      remoteRatio,
    ]);
  }

  // Inject 4 exact duplicate records to make duplicate detection & cleaning tangible
  rows.push([...rows[4]]);
  rows.push([...rows[18]]);
  rows.push([...rows[32]]);
  rows.push([...rows[55]]);

  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}

function generateEcommerceCsv(): string {
  const headers = [
    'order_id',
    'category',
    'channel',
    'customer_segment',
    'unit_price',
    'quantity',
    'discount_pct',
    'shipping_days',
    'order_total',
    'satisfaction_rating',
  ];

  const categories = ['Electronics', 'Home & Office', 'Apparel', 'Sports', 'Books'];
  const channels = ['Web', 'Mobile App', 'Partner Marketplace'];
  const segments = ['Consumer', 'SMB', 'Enterprise'];

  let seed = 8831;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const rows: string[][] = [];
  for (let i = 1; i <= 96; i++) {
    const cat = categories[Math.floor(rand() * categories.length)];
    const chan = channels[Math.floor(rand() * channels.length)];
    const seg = segments[Math.floor(rand() * segments.length)];

    const basePrice =
      cat === 'Electronics' ? 240 : cat === 'Home & Office' ? 130 : cat === 'Sports' ? 85 : cat === 'Apparel' ? 58 : 24;
    let price = Number((basePrice * (0.6 + rand() * 0.9)).toFixed(2));
    let qty = Math.max(1, Math.round(1 + rand() * (seg === 'Enterprise' ? 12 : 4)));
    const discount = Math.round(rand() * 25);
    let shipping = Math.max(1, Math.round(2 + rand() * 6));
    let total = Number((price * qty * (1 - discount / 100)).toFixed(2));
    let rating = Number(Math.max(1, Math.min(5, 4.4 - shipping * 0.12 + (rand() - 0.5) * 1.1)).toFixed(1));

    if (i === 11) total = 4850.0;
    if (i === 52) price = 1499.99;
    if (i === 77) shipping = 19;

    rows.push([
      `ORD-${String(5000 + i)}`,
      i % 21 === 0 ? '' : cat,
      chan,
      seg,
      i % 16 === 0 ? '' : String(price),
      String(qty),
      String(discount),
      i % 18 === 0 ? '' : String(shipping),
      String(total),
      i % 14 === 0 ? '' : String(rating),
    ]);
  }

  rows.push([...rows[7]]);
  rows.push([...rows[24]]);
  rows.push([...rows[61]]);

  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
}

export const SAMPLE_DATASETS: SampleDatasetDescriptor[] = [
  {
    id: 'workforce',
    name: 'Workforce Compensation & Performance',
    description: '120 employee records across 10 attributes with missing values, 4 duplicates, and compensation outliers.',
    fileName: 'workforce_compensation_sample.csv',
    csvContent: generateWorkforceCsv(),
  },
  {
    id: 'ecommerce',
    name: 'Retail Orders & Fulfillment',
    description: '99 e-commerce orders across 10 attributes with pricing, discounts, shipping delays, and duplicate records.',
    fileName: 'retail_orders_sample.csv',
    csvContent: generateEcommerceCsv(),
  },
];
