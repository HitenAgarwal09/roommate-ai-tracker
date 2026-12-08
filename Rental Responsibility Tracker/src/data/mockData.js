/**
 * Seed data for Shared-Rental Responsibility Tracker (Indian Household & ₹ INR Edition)
 * Team: Aditya Kumar Mishra, Yuvraj Singh, Mohit Raj Gupta, Vaibhav Chandra, Hiten Agarwal
 */

export const INITIAL_HOUSEHOLD = {
  id: "house-101",
  name: "Shanti Niketan Residency • Flat 402",
  address: "Law Gate, Phagwara, Jalandhar, Punjab 144411",
  inviteCode: "FLAT-402X",
  monthlyRent: 30000,
  leaseStartDate: "2026-08-01",
  leaseEndDate: "2027-07-31",
  wifiName: "JioFiber_5G_Flat402",
  wifiPassword: "lpu_ai_roommates_2026",
};

export const INITIAL_ROOMMATES = [
  {
    id: "rm-1",
    name: "Aditya Kumar Mishra",
    role: "Household Organiser • AI & ML Lead",
    avatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80",
    color: "indigo",
    room: "Master Suite (Attached Bath)",
    roomSqFt: 220,
    rentSharePercent: 24, // ₹7,200
    karmaPoints: 145,
    avgPaymentDelayDays: 0,
    email: "aditya.12502927@lpu.in",
    phone: "+91 98765 43210",
    paymentHandle: "aditya@okaxis",
    isCurrentUser: true,
    isOrganiser: true,
  },
  {
    id: "rm-2",
    name: "Yuvraj Singh",
    role: "Algorithms & Forecasting Researcher",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
    color: "emerald",
    room: "Bedroom 2 (Balcony View)",
    roomSqFt: 190,
    rentSharePercent: 20, // ₹6,000
    karmaPoints: 130,
    avgPaymentDelayDays: 3, // Historically pays ~3 days late -> triggers early behaviour-aware reminder
    email: "yuvraj.12521944@lpu.in",
    phone: "+91 98765 43211",
    paymentHandle: "yuvraj@ybl",
    isCurrentUser: false,
    isOrganiser: false,
  },
  {
    id: "rm-3",
    name: "Mohit Raj Gupta",
    role: "System Architect & Chores Lead",
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
    color: "amber",
    room: "Bedroom 3 (Corner Window)",
    roomSqFt: 175,
    rentSharePercent: 19, // ₹5,700
    karmaPoints: 120,
    avgPaymentDelayDays: 1,
    email: "mohit.12523552@lpu.in",
    phone: "+91 98765 43212",
    paymentHandle: "mohit@paytm",
    isCurrentUser: false,
    isOrganiser: false,
  },
  {
    id: "rm-4",
    name: "Vaibhav Chandra",
    role: "Full-Stack & Database Engineer",
    avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80",
    color: "purple",
    room: "Bedroom 4 (East Facing)",
    roomSqFt: 175,
    rentSharePercent: 19, // ₹5,700
    karmaPoints: 135,
    avgPaymentDelayDays: -2, // Pays 2 days early
    email: "vaibhav.12525055@lpu.in",
    phone: "+91 98765 43213",
    paymentHandle: "vaibhav@oksbi",
    isCurrentUser: false,
    isOrganiser: false,
  },
  {
    id: "rm-5",
    name: "Hiten Agarwal",
    role: "Analytics & SDG Sustainability Lead",
    avatar: "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150&auto=format&fit=crop&q=80",
    color: "cyan",
    room: "Bedroom 5 (Study Alcove)",
    roomSqFt: 165,
    rentSharePercent: 18, // ₹5,400
    karmaPoints: 150,
    avgPaymentDelayDays: -1,
    email: "hiten.12524549@lpu.in",
    phone: "+91 98765 43214",
    paymentHandle: "hiten@okicici",
    isCurrentUser: false,
    isOrganiser: false,
  },
];

export const INITIAL_BILLS = [
  {
    id: "bill-1",
    title: "Monthly Flat Rent (November 2026)",
    category: "Rent",
    amount: 30000,
    dueDate: "2026-11-01",
    status: "paid", // 'paid' | 'pending' | 'overdue'
    paidById: "rm-1",
    splitRule: "percentage",
    customShares: {
      "rm-1": 7200,
      "rm-2": 6000,
      "rm-3": 5700,
      "rm-4": 5700,
      "rm-5": 5400,
    },
    notes: "NEFT / UPI transfer to Landlord Sharma Ji.",
    isRecurring: true,
  },
  {
    id: "bill-2",
    title: "PSPCL Electricity & Power Bill",
    category: "Electricity",
    amount: 4850.00,
    dueDate: "2026-11-08",
    status: "pending",
    paidById: null,
    splitRule: "equal",
    notes: "Geyser and room heater load increased during November cold wave.",
    isRecurring: true,
  },
  {
    id: "bill-3",
    title: "JioFiber Gigabit Broadband (300 Mbps)",
    category: "Internet",
    amount: 1178.00,
    dueDate: "2026-11-15",
    status: "paid",
    paidById: "rm-3",
    splitRule: "equal",
    notes: "Auto-debited via Mohit's UPI Autopay on the 1st.",
    isRecurring: true,
  },
  {
    id: "bill-4",
    title: "Municipal Water & RO Maintenance",
    category: "Water",
    amount: 850.00,
    dueDate: "2026-11-12",
    status: "pending",
    paidById: null,
    splitRule: "equal",
    notes: "Bimonthly society water & Kent RO filter service.",
    isRecurring: true,
  },
  {
    id: "bill-5",
    title: "Indane LPG Cylinder Refill & Piped Gas",
    category: "Gas",
    amount: 1120.00,
    dueDate: "2026-11-02",
    status: "overdue",
    paidById: null,
    splitRule: "equal",
    notes: "Booking overdue by 2 days! Settle immediately to avoid late charges.",
    isRecurring: true,
  },
  {
    id: "bill-6",
    title: "Society Maintenance & Swachh Waste Collection",
    category: "Trash",
    amount: 1500.00,
    dueDate: "2026-11-20",
    status: "paid",
    paidById: "rm-4",
    splitRule: "equal",
    notes: "Paid at RWA society office by Vaibhav.",
    isRecurring: true,
  },
];

export const INITIAL_EXPENSES = [
  {
    id: "exp-1",
    title: "Reliance Smart Bazaar Monthly Ration & Groceries",
    category: "Groceries",
    amount: 3450.00,
    paidById: "rm-5", // Hiten
    date: "2026-11-02",
    splitRule: "equal",
    splitWithIds: ["rm-1", "rm-2", "rm-3", "rm-4", "rm-5"],
    notes: "Aashirvaad Atta 10kg, Basmati Rice, Toor Dal, Amul Ghee, Tata Tea & spices.",
    receiptImg: null,
  },
  {
    id: "exp-2",
    title: "DMart Cleaning & Kitchen Supplies",
    category: "Household",
    amount: 1240.00,
    paidById: "rm-1", // Aditya
    date: "2026-11-01",
    splitRule: "equal",
    splitWithIds: ["rm-1", "rm-2", "rm-3", "rm-4", "rm-5"],
    notes: "Vim liquid, Lizol floor cleaner, Surf Excel 2kg, garbage bags & scrubbers.",
    receiptImg: null,
  },
  {
    id: "exp-3",
    title: "Shared Study Hall Wipro LED Lamp & Extension Board",
    category: "Furniture",
    amount: 2150.00,
    paidById: "rm-2", // Yuvraj
    date: "2026-10-28",
    splitRule: "equal",
    splitWithIds: ["rm-1", "rm-2", "rm-3", "rm-4", "rm-5"],
    notes: "Ordered via Amazon for project late-night coding sessions.",
    receiptImg: null,
  },
  {
    id: "exp-4",
    title: "Blinkit Fresh Dairy, Paneer & Vegetables",
    category: "Groceries",
    amount: 890.00,
    paidById: "rm-3", // Mohit
    date: "2026-11-03",
    splitRule: "equal",
    splitWithIds: ["rm-1", "rm-2", "rm-3", "rm-4", "rm-5"],
    notes: "Amul Taaza milk, fresh malai paneer, onions, tomatoes & coriander.",
    receiptImg: null,
  },
  {
    id: "exp-5",
    title: "Geyser Thermostat & RO Filter Candle Replacement",
    category: "Maintenance",
    amount: 1650.00,
    paidById: "rm-4", // Vaibhav
    date: "2026-10-25",
    splitRule: "equal",
    splitWithIds: ["rm-1", "rm-2", "rm-3", "rm-4", "rm-5"],
    notes: "Urban Company technician visit charge + spare parts.",
    receiptImg: null,
  },
];

export const INITIAL_CHORES = [
  {
    id: "chore-1",
    title: "Kitchen Platform, Gas Stove & Chimney Deep Clean",
    category: "Kitchen",
    assignedRoommateId: "rm-2", // Yuvraj
    dueDate: "2026-11-07",
    cadence: "Weekly",
    status: "pending",
    karmaPoints: 20,
    description: "Degrease 3-burner gas stove, wipe granite counter, and clean sink strainer.",
  },
  {
    id: "chore-2",
    title: "Segregate Wet/Dry Waste & Hand Over to Municipal Van",
    category: "General",
    assignedRoommateId: "rm-3", // Mohit
    dueDate: "2026-11-05",
    cadence: "Daily",
    status: "pending",
    karmaPoints: 15,
    description: "Empty green & blue dustbins before the 8:00 AM Swachh Bharat collection van arrives.",
  },
  {
    id: "chore-3",
    title: "Common Washroom & Geyser Area Sanitization",
    category: "Bathroom",
    assignedRoommateId: "rm-1", // Aditya
    dueDate: "2026-11-04",
    cadence: "Weekly",
    status: "completed",
    karmaPoints: 25,
    description: "Scrub floor tiles with Harpic/Lizol, clean mirror and descale showerhead.",
    completedAt: "2026-11-04",
  },
  {
    id: "chore-4",
    title: "Drawing Room Sweeping, Mopping & Balcony Dusting",
    category: "Living Room",
    assignedRoommateId: "rm-4", // Vaibhav
    dueDate: "2026-11-09",
    cadence: "Weekly",
    status: "pending",
    karmaPoints: 20,
    description: "Mop vitrified tiles with Lizol, dust router table and study desk.",
  },
  {
    id: "chore-5",
    title: "Night Utensil Wash & Kent RO Water Jug Refill",
    category: "Kitchen",
    assignedRoommateId: "rm-5", // Hiten
    dueDate: "2026-11-05",
    cadence: "Daily",
    status: "pending",
    karmaPoints: 15,
    description: "Clear dinner kadhai/tawa from sink and fill 20L drinking water dispenser.",
  },
];

export const INITIAL_PANTRY_ITEMS = [
  {
    id: "pantry-1",
    name: "Amul Gold Full Cream Milk (2 Litres)",
    quantity: "1 Litre pouch left",
    purchasedBy: "rm-5",
    expiresOn: "2026-11-06",
    category: "Dairy",
    shared: true,
  },
  {
    id: "pantry-2",
    name: "Fresh Malai Paneer Block (400g)",
    quantity: "250g remaining",
    purchasedBy: "rm-3",
    expiresOn: "2026-11-07",
    category: "Dairy & Eggs",
    shared: true,
  },
  {
    id: "pantry-3",
    name: "Fresh Palak (Spinach) & Methi Bundle",
    quantity: "2 bunches (unopened)",
    purchasedBy: "rm-1",
    expiresOn: "2026-11-05",
    category: "Produce",
    shared: true,
  },
  {
    id: "pantry-4",
    name: "Brown Bread & Pav Pack",
    quantity: "8 slices left",
    purchasedBy: "rm-2",
    expiresOn: "2026-11-08",
    category: "Bakery",
    shared: true,
  },
  {
    id: "pantry-5",
    name: "Mother Dairy Classic Dahi (Curd 1kg)",
    quantity: "600g tub left",
    purchasedBy: "rm-4",
    expiresOn: "2026-11-10",
    category: "Dairy",
    shared: true,
  },
  {
    id: "pantry-6",
    name: "Ripe Tomatoes, Green Chillies & Ginger",
    quantity: "1.2 kg basket",
    purchasedBy: "rm-2",
    expiresOn: "2026-11-06",
    category: "Produce",
    shared: true,
  },
];

export const INITIAL_ECO_METRICS = {
  currentMonth: {
    electricityKwh: 385,
    electricityBaseline: 320, // kWh
    waterGallons: 3800,
    waterBaseline: 4200, // Litres
    gasTherms: 14,
    gasBaseline: 12,
    recyclingRatePercent: 74,
  },
  monthlyTrends: [
    { month: "Jun", electricity: 420, water: 4400, gas: 11, cost: 5200 },
    { month: "Jul", electricity: 490, water: 4800, gas: 11, cost: 6150 },
    { month: "Aug", electricity: 460, water: 4650, gas: 12, cost: 5800 },
    { month: "Sep", electricity: 360, water: 4100, gas: 12, cost: 4650 },
    { month: "Oct", electricity: 310, water: 3900, gas: 13, cost: 4120 },
    { month: "Nov (Est)", electricity: 385, water: 3800, gas: 14, cost: 4850 },
  ],
  aiEcoSuggestions: [
    {
      title: "Geyser & AC Smart Timer Schedule",
      impact: "Save ~₹1,150/month",
      sdg: "SDG 11: Sustainable Cities",
      description: "Switching off bathroom geysers immediately after morning showers (7–9 AM) reduces PSPCL peak tariff consumption by ~18%.",
      badge: "High Impact",
    },
    {
      title: "Zero Food Waste Alert: Palak Paneer Tonight",
      impact: "Save ~₹1,800/month & 14kg CO2",
      sdg: "SDG 12: Responsible Consumption",
      description: "Fresh Palak and Malai Paneer expire within 48 hours. Cook shared Palak Paneer & Rotis tonight to prevent spoilage.",
      badge: "Urgent Action",
    },
    {
      title: "5-Star Inverter Eco Mode & Cold Wash",
      impact: "Save ~₹640/month",
      sdg: "SDG 12: Responsible Consumption",
      description: "Running the shared washing machine on Cold Wash mode cuts water-heating electricity draw by 85%.",
      badge: "Easy Win",
    },
  ],
};

export const INITIAL_AUDIT_LOGS = [
  {
    id: "log-seed-1",
    entityType: "Household",
    entityId: "house-101",
    action: "CREATED",
    actorName: "Aditya Kumar Mishra",
    summary: "Initialized household 'Shanti Niketan Residency • Flat 402' with room-weighted rent split rules (24% / 20% / 19% / 19% / 18%).",
    timestamp: "2026-11-01T09:15:00.000Z"
  },
  {
    id: "log-seed-2",
    entityType: "Bill",
    entityId: "bill-1",
    action: "PAID",
    actorName: "Aditya Kumar Mishra",
    summary: "Paid Monthly Flat Rent (November 2026) of ₹30,000.00 via UPI/NEFT to Landlord Sharma Ji.",
    timestamp: "2026-11-01T14:20:00.000Z"
  },
  {
    id: "log-seed-3",
    entityType: "Expense",
    entityId: "exp-1",
    action: "CREATED",
    actorName: "Hiten Agarwal",
    summary: "Logged shared expense 'Reliance Smart Bazaar Monthly Ration & Groceries' (₹3,450.00) split equally across 5 roommates.",
    timestamp: "2026-11-02T18:05:00.000Z"
  },
  {
    id: "log-seed-4",
    entityType: "Chore",
    entityId: "chore-3",
    action: "COMPLETED",
    actorName: "Aditya Kumar Mishra",
    summary: "Completed chore 'Common Washroom & Geyser Area Sanitization' (+25 Karma pts awarded).",
    timestamp: "2026-11-04T11:30:00.000Z"
  }
];
