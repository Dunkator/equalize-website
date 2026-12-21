export const mentalLoadCategories = [
  { id: 'food', label: 'Food and meals' },
  { id: 'shopping', label: 'Shopping and supplies' },
  { id: 'routines', label: 'Home routines' },
  { id: 'administration', label: 'Household administration' },
  { id: 'finances', label: 'Finances' },
  { id: 'childcare', label: 'Childcare and school' },
  { id: 'pets', label: 'Pets' },
  { id: 'maintenance', label: 'Maintenance' },
  { id: 'appointments', label: 'Appointments and care' },
  { id: 'family', label: 'Family and household coordination' },
];

export const mentalLoadResponsibilities = [
  // Food and meals
  { id: 'mental-meal-planning', title: 'Meal planning', categoryId: 'food', starter: true },
  { id: 'mental-food-on-hand', title: 'Deciding which food needs using soon', categoryId: 'food' },
  { id: 'mental-packed-lunches', title: 'Organising packed lunches', categoryId: 'food' },
  { id: 'mental-leftovers', title: 'Planning leftovers and freezer meals', categoryId: 'food' },
  { id: 'mental-food-preferences', title: 'Keeping track of household food preferences', categoryId: 'food' },

  // Shopping and supplies
  {
    id: 'mental-supplies',
    title: 'Keeping household supplies stocked',
    categoryId: 'shopping',
    starter: true,
  },
  {
    id: 'mental-grocery-stock',
    title: 'Checking which groceries are already in stock',
    categoryId: 'shopping',
  },
  { id: 'mental-shopping-list', title: 'Maintaining the shopping list', categoryId: 'shopping' },
  { id: 'mental-shopping-trips', title: 'Planning grocery trips and orders', categoryId: 'shopping' },
  {
    id: 'mental-order-issues',
    title: 'Following up on missing items or substitutions',
    categoryId: 'shopping',
  },

  // Home routines
  { id: 'mental-laundry', title: 'Laundry', categoryId: 'routines', starter: true },
  { id: 'mental-bedding', title: 'Keeping track of bedding changes', categoryId: 'routines' },
  { id: 'mental-cleaning', title: 'Coordinating cleaning', categoryId: 'routines' },
  {
    id: 'mental-waste-collections',
    title: 'Tracking waste and recycling collections',
    categoryId: 'routines',
  },
  {
    id: 'mental-seasonal-storage',
    title: 'Managing seasonal changes to household storage',
    categoryId: 'routines',
  },

  // Household administration
  { id: 'mental-documents', title: 'Keeping household documents organised', categoryId: 'administration' },
  {
    id: 'mental-correspondence',
    title: 'Following up on household correspondence',
    categoryId: 'administration',
  },
  { id: 'mental-deadlines', title: 'Tracking household forms and deadlines', categoryId: 'administration' },
  {
    id: 'mental-address-details',
    title: 'Keeping address and contact details up to date',
    categoryId: 'administration',
  },
  {
    id: 'mental-receipts-warranties',
    title: 'Keeping receipts and warranties easy to find',
    categoryId: 'administration',
  },

  // Finances
  { id: 'mental-bills', title: 'Reviewing bills', categoryId: 'finances', starter: true },
  { id: 'mental-shared-spending', title: 'Recording shared spending', categoryId: 'finances' },
  { id: 'mental-irregular-costs', title: 'Planning for irregular household costs', categoryId: 'finances' },
  { id: 'mental-reimbursements', title: 'Following up on shared reimbursements', categoryId: 'finances' },
  { id: 'mental-subscriptions', title: 'Keeping subscriptions under review', categoryId: 'finances' },
  { id: 'mental-due-dates', title: 'Tracking when regular bills are due', categoryId: 'finances' },

  // Childcare and school
  { id: 'mental-childcare-cover', title: 'Coordinating childcare cover', categoryId: 'childcare' },
  {
    id: 'mental-changing-needs',
    title: 'Keeping track of children’s changing clothing and equipment needs',
    categoryId: 'childcare',
  },
  {
    id: 'mental-school-messages',
    title: 'Keeping up with school or childcare messages',
    categoryId: 'childcare',
  },
  {
    id: 'mental-school-paperwork',
    title: 'Managing school forms and permission slips',
    categoryId: 'childcare',
  },
  {
    id: 'mental-school-travel',
    title: 'Coordinating school or childcare drop-offs and pickups',
    categoryId: 'childcare',
  },
  {
    id: 'mental-school-supplies',
    title: 'Keeping school and activity supplies ready',
    categoryId: 'childcare',
  },

  // Pets
  { id: 'mental-pet-supplies', title: 'Keeping pet food and supplies stocked', categoryId: 'pets' },
  { id: 'mental-pet-routines', title: 'Keeping track of everyday pet care routines', categoryId: 'pets' },
  { id: 'mental-vet-appointments', title: 'Arranging vet appointments', categoryId: 'pets' },
  { id: 'mental-pet-cover', title: 'Organising pet care while the household is away', categoryId: 'pets' },
  {
    id: 'mental-pet-documents',
    title: 'Keeping pet records and contact details organised',
    categoryId: 'pets',
  },

  // Maintenance
  { id: 'mental-repairs', title: 'Arranging repairs', categoryId: 'maintenance', starter: true },
  { id: 'mental-appliance-upkeep', title: 'Tracking appliance upkeep', categoryId: 'maintenance' },
  { id: 'mental-seasonal-upkeep', title: 'Planning seasonal home maintenance', categoryId: 'maintenance' },
  {
    id: 'mental-maintenance-supplies',
    title: 'Keeping maintenance tools and supplies available',
    categoryId: 'maintenance',
  },
  {
    id: 'mental-bulky-removal',
    title: 'Arranging removal of broken or bulky household items',
    categoryId: 'maintenance',
  },

  // Appointments and care
  { id: 'mental-appointments', title: 'Arranging appointments', categoryId: 'appointments', starter: true },
  {
    id: 'mental-regular-support',
    title: 'Coordinating regular support with someone who needs it',
    categoryId: 'appointments',
  },
  {
    id: 'mental-appointment-travel',
    title: 'Coordinating transport to appointments',
    categoryId: 'appointments',
  },
  {
    id: 'mental-appointment-paperwork',
    title: 'Preparing paperwork for appointments',
    categoryId: 'appointments',
  },
  {
    id: 'mental-appointment-follow-up',
    title: 'Keeping track of follow-up actions after appointments',
    categoryId: 'appointments',
  },
  {
    id: 'mental-practical-support',
    title: 'Checking what practical support household members need',
    categoryId: 'appointments',
  },

  // Family and household coordination
  {
    id: 'mental-shared-calendar',
    title: 'Keeping everyone up to date when household plans change',
    categoryId: 'family',
  },
  { id: 'mental-visits', title: 'Coordinating visits with friends and family', categoryId: 'family' },
  { id: 'mental-occasions', title: 'Remembering birthdays and other occasions', categoryId: 'family' },
  { id: 'mental-travel', title: 'Organising holiday or travel plans', categoryId: 'family' },
  {
    id: 'mental-household-cover',
    title: 'Arranging who handles home routines when someone is away',
    categoryId: 'family',
  },
];
