# Batch 2 founder review

W06-P05 · Follow-up to provisional approval at `10a5c7e` · Local review checkpoint

The six tools share the approved money and household modules. The founder amendments below follow checkpoint `842ff53`. The payment-status workflow, interactive pages and printable layouts are specified for a later integration phase.

[Decisions](#decisions-for-the-founder) · [Tools](#six-tool-handoff) · [Independent findings](#independent-findings-and-amendments) · [Shopping](#shopping-catalogue) · [Mental load](#mental-load-catalogue) · [First apartment](#first-apartment-catalogue) · [Design handoff](#integration-and-design-handoff)

## Decisions for the founder

See the [Sunday recurrence decision](w06-recurrence-review.md) and [integration contract for all three foundations](w06-integration-contract.md). The proposed contract covers the transition from the temporary checkout arrangements below.

| Decision | Founder direction or proposal | Effect |
| --- | --- | --- |
| How should a custom grocery period compare with a month? | Approved. Use the 52-week planning convention and label the comparison “Estimated monthly equivalent”. | A custom 28-day budget of £280 gives £303.33 per average month. Choosing February in Monthly mode keeps the monthly budget at £280. Dates and the exact balance stay visible. |
| Which shopping suggestions belong at launch? | Include Nappies and Pet food as optional Household suggestions. Keep the initial list empty, both optional starters and nine quick-add choices. | Shoppers can browse 207 suggestions and select up to 200 rows per trip. |
| How should we present household work? | Retain six starters and the optional catalogue. Show labelled counts by stage with shared responsibilities identified separately and one discussion prompt. | A shared stage can appear under multiple people. Counts describe reported stages only. Omit fairness scores, rankings and percentages of total work. |
| What should “Essentials” select? | Keep the 15-item starter. Offer up to 38 essentials after profile filtering, including handover checks. | The shared-purchases task appears for shared/family profiles. An unspecified profile exposes all options. “Already owned or provided” lets renters account for supplied items. |
| Where should the tools appear? | Proposed grouping puts both bill tools in Money & bills, the two food tools in Shopping & groceries and both Mental Load and First Apartment in Household organisation. | Planning, care and coordination extend beyond cleaning. Keep the proposed Mental Load route and cross-link to chores on release. |

## Six-tool handoff

All pages are free and use memory-only entries. Every populated result supports browser Print / Save as PDF and CSV. The three money tools also offer plain-text copy. The links below are proposed paths.

| Tool and URL | Primary purpose | Inputs | Outputs | Printable requirements | Dependencies |
| --- | --- | --- | --- | --- | --- |
| Grocery budget calculator<br>`/tools/grocery-budget-calculator/` | Plan a chosen grocery amount | Budget, period, optional dates, size, category amounts or percentages, one spend total | Allocations, equivalents, utilisation, signed balance and daily average when available | Dates, calculation basis, amounts, labelled utilisation and overage. Omit planning note. | Money and weighted allocation, calendar helpers, grocery calculation |
| Monthly bill tracker<br>`/tools/monthly-bill-tracker/` | Track actual due dates | Month, week start, bills, first due dates, cadence, amounts, temporary paid marks, today | Agenda, calendar, scheduled/paid/outstanding, next unpaid and overdue | Full seven-column calendar or agenda, named dates, text statuses and overflow continuation | Anchored occurrences, date and money cores, future session adapter |
| Household bills calculator<br>`/tools/household-bills-calculator/` | Compare recurring costs | Currency, labelled amounts and frequencies | Weekly and monthly averages and annualised estimate | Entered rows, totals, annual factors and estimate caveat | Money core, cadence and aggregate rounding |
| Mental load checklist<br>`/tools/mental-load-checklist/` | Discuss responsibility across stages | People, responsibilities, noticing/planning/completing choices | Responsibility map and member-by-stage counts | Generic labels by default, status legend, shared-count explanation and discussion prompt | Household identity/validation, responsibilities and future stage adapter |
| Printable shopping list<br>`/tools/printable-shopping-list/` | Organise one shopping trip | Categories, suggestions, custom items, optional quantities and ticks | Grouped list or blank template | Current or empty ticks, or headings with writing lines on an empty draft | Shopping suggestions, household identity, quantity-aware checklist adapter |
| First apartment checklist<br>`/tools/first-apartment-checklist/` | Plan initial setup and purchases | Optional profile, starter/preset, editable entries, notes, status | Prioritised move-in plan and status totals | Group by priority or category, current or unmarked status, visible notes | Move-in catalogue, household checklist updates and separate status fields |

## Independent findings and amendments

Four reviewers inspected the provisional work independently and read-only. The changes below reflect the parent review.

- **Shopping.** The original 183 labels had no exact normalised collision. Burgers and burger patties overlapped, Bakery had only two entries and Other mixed snacks with staples. The revision consolidates the burger pair, expands Bakery, separates Snacks, moves breakfast staples and spreads to Pantry and adds Chilled foods. The first revision added 23 suggestions. After checking labels and aliases at `842ff53`, we added two more. The existing pet supplies prompt was a mental load responsibility, outside the shopping catalogue. Existing item IDs survive category moves. The retired burger ID maps to the retained entry. Searches such as “chips” or “squash” can have two legitimate meanings. Show matching labels with their categories and let the shopper choose.
- **Mental load.** The six starters were neutral. Optional coverage leaned towards school and appointments. Added changing children's needs, regular support and bill due dates. Rephrased calendar and absence prompts around communicating changes and arranging cover. Households may edit or omit overlaps such as broad “supplies” and separate grocery or pet supplies.
- **First apartment.** The original 100 entries missed practical handover checks. Added condition, opening meter readings, water and power, alarms, first-night access to water and regular medicines, and a sleeping arrangement. Moved contact details and shared purchases earlier. Furniture purchases are optional. Supplied appliance instructions can apply to either furnishing profile. A pan moved to the first week, seating and doormat to later, and a kitchen bin became optional.
- **Calculations and architecture.** The reviewer found that annualised bill rows lost supplied identities and fallback labels could change after deletion. The calculator now retains and validates supplied IDs and creation indices while accepting simple arithmetic lists. Conflicting row currencies fail for bills and grocery allocations. Independent checks covered all 1,212 supported calendar months and 12,000 custom-range examples. The automated suite records reproducible boundary and reconciliation fixtures.

### Grocery dates and rounding

The user picks a weekly or fortnightly start, a calendar month, or both endpoints of a custom range. A payday period can end the day before the next payday. For example, 22 December 2027 through 25 January 2028 spans 35 days. On 1 January, £350 budgeted less £100 spent leaves £250 for 25 days, or £10 per day.

For a custom interval, divide the budget by its inclusive length only when computing each final equivalent. Use seven days per week and 52 weeks per 12 months. One day is valid. A future period retains every day and an expired period has zero days and no daily figure. A remaining deficit stays visible even when the available daily amount is zero. A daily average is rounded once. Dividing £8.99 across two days displays £4.50 with the original £8.99 balance. Category amounts plus unallocated funds always equal the entered budget. The only spending input is the optional cumulative actual for that period.

## Shopping catalogue

**207 suggestions · 11 category headings · 79 entries with aliases.** The Flutter source supplied 191 labels. Excluding eight alcohol labels and consolidating the burger pair left 182 distinct suggestions. **New** marks the 25 website additions. The tables show every display label and available search synonym. Custom entries can cover specialist preferences. The shipped suggestions exclude brand-specific offers, prescription lists and prices.

- **Quick add** — Bread, Milk, Eggs, Banana, Tomato, Potato, Pasta, Rice, Toilet paper.
- **Fresh essentials** — Apple, Banana, Carrot, Potato, Tomato, Bread, Eggs, Milk.
- **Pantry basics** — Oats, Pasta, Rice, Canned tomatoes, Chickpeas, Olive oil, Salt, Ground pepper.

### Produce (53)

| Suggestion | Search aliases |
| --- | --- |
| Apple | apples |
| Banana | bananas |
| Blackberry | blackberries |
| Blueberry | blueberries |
| Grapefruit | — |
| Grapes | — |
| Kiwi | — |
| Lemon | — |
| Lime | — |
| Mango | — |
| Melon | — |
| Orange | — |
| Peach | — |
| Pear | — |
| Pineapple | — |
| Plum | — |
| Raspberry | raspberries |
| Strawberry | strawberries |
| Watermelon | — |
| Arugula | rocket |
| Cabbage | — |
| Kale | — |
| Lettuce | — |
| Spinach | — |
| Beet | beetroot |
| Carrot | carrots |
| Garlic | — |
| Ginger | — |
| Onion | onions |
| Potato | potatoes |
| Sweet potato | sweet potatoes |
| Avocado | — |
| Cucumber | — |
| Green onion | spring onion, spring onions, scallion, scallions |
| Bell pepper | bell peppers, sweet pepper, capsicum |
| Tomato | tomatoes |
| Broccoli | — |
| Cauliflower | — |
| Eggplant | aubergine |
| Green beans | — |
| Mushroom | mushrooms |
| Zucchini | courgette |
| Basil | — |
| Cilantro | fresh coriander |
| Mint | — |
| Parsley | — |
| Rosemary | — |
| Thyme | — |
| Salad leaves **New** | salad greens |
| Celery **New** | — |
| Fresh sweetcorn **New** | corn on the cob |
| Chilli peppers **New** | chillies, chili peppers, chiles |
| Butternut squash **New** | squash |

### Bakery (6)

| Suggestion | Search aliases |
| --- | --- |
| Bread | — |
| Wraps | tortillas |
| Bread rolls **New** | buns |
| Bagels **New** | — |
| Pitta bread **New** | pita bread |
| Naan bread **New** | — |

### Meat and fish (31)

| Suggestion | Search aliases |
| --- | --- |
| Chicken | — |
| Chicken breast | — |
| Chicken thighs | — |
| Chicken wings | — |
| Duck | — |
| Ground turkey | turkey mince |
| Whole chicken | — |
| Beef joint | beef roast |
| Ground beef | beef mince, minced beef |
| Meatballs | — |
| Steak | — |
| Ground lamb | lamb mince, minced lamb |
| Lamb chops | — |
| Lamb leg | leg of lamb |
| Lamb steaks | — |
| Bacon | — |
| Gammon | — |
| Ground pork | pork mince, minced pork |
| Pork belly | — |
| Pork chops | — |
| Sausages | — |
| Burger patties | burgers, hamburgers |
| Chorizo | — |
| Ham | — |
| Kebabs | kabobs |
| Cod | — |
| Fish fillets | — |
| Haddock | — |
| Salmon | — |
| Shrimp | prawns |
| Fresh tuna | — |

### Dairy, eggs and alternatives (19)

| Suggestion | Search aliases |
| --- | --- |
| Almond milk | — |
| Cream | — |
| Milk | — |
| Oat milk | — |
| Soy milk | soya milk |
| Cheddar | — |
| Cheese | — |
| Cream cheese | — |
| Feta | — |
| Halloumi | — |
| Mozzarella | — |
| Parmesan | — |
| Eggs | — |
| Butter | — |
| Margarine | — |
| Flavored yogurt | flavoured yoghurt, flavored yoghurt, flavoured yogurt |
| Greek yogurt | greek yoghurt |
| Sour cream | soured cream |
| Yogurt | yoghurt |

### Chilled foods (2)

| Suggestion | Search aliases |
| --- | --- |
| Tofu **New** | — |
| Hummus **New** | houmous |

### Pantry (40)

| Suggestion | Search aliases |
| --- | --- |
| Flour | — |
| Noodles | — |
| Oats | — |
| Pasta | — |
| Rice | — |
| Baked beans | — |
| Canned tomatoes | tinned tomatoes, tins of tomatoes |
| Chickpeas | garbanzo beans |
| Lentils | — |
| Canned sweetcorn | tinned sweetcorn, canned corn, tinned corn |
| Canned tuna | tinned tuna |
| Ketchup | — |
| Mayonnaise | mayo |
| Mustard | — |
| Olive oil | — |
| Soy sauce | — |
| Vinegar | — |
| Baking powder | — |
| Cocoa powder | — |
| Sugar | — |
| Vanilla extract | — |
| Dried herbs | — |
| Ground pepper | black pepper |
| Salt | — |
| Spices | — |
| Stock cubes | bouillon cubes |
| Cereal | — |
| Granola | — |
| Honey | — |
| Jam | — |
| Yeast extract spread | — |
| Chocolate hazelnut spread | — |
| Peanut butter | — |
| Kidney beans **New** | — |
| Black beans **New** | — |
| Coconut milk **New** | — |
| Tomato paste **New** | tomato purée, tomato puree |
| Cooking oil **New** | vegetable oil |
| Soup **New** | — |
| Bicarbonate of soda **New** | baking soda |

### Frozen (14)

| Suggestion | Search aliases |
| --- | --- |
| Edamame | — |
| Mixed vegetables | mixed veg |
| Peas | frozen peas |
| Frozen sweetcorn | frozen corn |
| Fish sticks | fish fingers |
| Pizza | frozen pizza |
| Ready meals | frozen meals, tv dinners |
| Fries | chips, french fries, oven chips |
| Garlic bread | — |
| Onion rings | — |
| Potato wedges | — |
| Frozen berries | — |
| Ice cream | — |
| Sorbet | — |

### Household (23)

| Suggestion | Search aliases |
| --- | --- |
| Bleach | — |
| Dish brush | washing-up brush |
| Dish soap | washing-up liquid, washing up liquid, dishwashing liquid |
| Sponges | — |
| Surface spray | — |
| Dryer sheets | tumble dryer sheets |
| Fabric softener | fabric conditioner |
| Washing powder | laundry powder, powdered laundry detergent |
| Paper towels | kitchen roll |
| Tissues | — |
| Toilet paper | toilet roll, bathroom tissue |
| Aluminum foil | aluminium foil, tin foil |
| Baking paper | parchment paper |
| Plastic wrap | cling film |
| Trash bags | bin bags, bin liners, rubbish bags, garbage bags |
| Resealable bags | zip lock bags, zip-top bags |
| Dishwasher tablets **New** | dishwasher pods |
| Liquid laundry detergent **New** | washing liquid, laundry liquid |
| Hand soap **New** | — |
| Toothpaste **New** | — |
| Shampoo **New** | — |
| Nappies **New** | nappy, diapers, diaper |
| Pet food **New** | dog food, cat food |

### Drinks (10)

| Suggestion | Search aliases |
| --- | --- |
| Coffee | — |
| Hot chocolate | — |
| Tea | — |
| Apple juice | — |
| Cranberry juice | — |
| Fruit squash | fruit cordial, squash |
| Orange juice | — |
| Pineapple juice | — |
| Sparkling water | seltzer |
| Still water | — |

### Snacks (9)

| Suggestion | Search aliases |
| --- | --- |
| Crackers | — |
| Nuts | — |
| Popcorn | — |
| Potato chips | crisps, chips |
| Rice cakes | — |
| Candy | sweets |
| Cereal bars | — |
| Chocolate | — |
| Cookies | biscuits |

### Other (0)

Permanent destination for uncategorised custom items. Blank templates can include this heading.

## Mental load catalogue

**53 responsibilities · 10 topics · 6 starters.** Bold entries marked “Starter” form the initial selection. Every suggestion is editable. The household chooses what applies and who, if anyone, is involved. No personal background, medical details or explanation of care needs is required.

For each of noticing, planning and completing, let people record one person, a shared group, no agreed owner, an unreviewed stage or a stage that does not apply. One shared planning stage with two participants appears in both members’ shared columns and once in the overall stage summary. Frequency, complexity and effort vary. Counts cannot establish how fair a household's arrangement is. A useful prompt is “Which responsibility would you like to talk about first?”

### Food and meals (5)

- **Meal planning · Starter**
- Deciding which food needs using soon
- Organising packed lunches
- Planning leftovers and freezer meals
- Keeping track of household food preferences

### Shopping and supplies (5)

- **Keeping household supplies stocked · Starter**
- Checking which groceries are already in stock
- Maintaining the shopping list
- Planning grocery trips and orders
- Following up on missing items or substitutions

### Home routines (5)

- **Laundry · Starter**
- Keeping track of bedding changes
- Coordinating cleaning
- Tracking waste and recycling collections
- Managing seasonal changes to household storage

### Household administration (5)

- Keeping household documents organised
- Following up on household correspondence
- Tracking household forms and deadlines
- Keeping address and contact details up to date
- Keeping receipts and warranties easy to find

### Finances (6)

- **Reviewing bills · Starter**
- Recording shared spending
- Planning for irregular household costs
- Following up on shared reimbursements
- Keeping subscriptions under review
- Tracking when regular bills are due

### Childcare and school (6)

- Coordinating childcare cover
- Keeping track of children’s changing clothing and equipment needs
- Keeping up with school or childcare messages
- Managing school forms and permission slips
- Coordinating school or childcare drop-offs and pickups
- Keeping school and activity supplies ready

### Pets (5)

- Keeping pet food and supplies stocked
- Keeping track of everyday pet care routines
- Arranging vet appointments
- Organising pet care while the household is away
- Keeping pet records and contact details organised

### Maintenance (5)

- **Arranging repairs · Starter**
- Tracking appliance upkeep
- Planning seasonal home maintenance
- Keeping maintenance tools and supplies available
- Arranging removal of broken or bulky household items

### Appointments and care (6)

- **Arranging appointments · Starter**
- Coordinating regular support with someone who needs it
- Coordinating transport to appointments
- Preparing paperwork for appointments
- Keeping track of follow-up actions after appointments
- Checking what practical support household members need

### Family and household coordination (5)

- Keeping everyone up to date when household plans change
- Coordinating visits with friends and family
- Remembering birthdays and other occasions
- Organising holiday or travel plans
- Arranging who handles home routines when someone is away

## First apartment catalogue

**106 entries · 8 categories · 15 starters · 38 essentials before profile filtering.** Comprehensive includes all applicable entries. Starter rows are also essentials. Optional items and tasks are available through Comprehensive or individual selection. An item can be owned, supplied, borrowed or arranged. Users can remove anything irrelevant.

Priorities refer to when an item or arrangement may help. “Before move-in” includes key handover. Profile tags limit suggestions only. Selected entries and notes survive profile changes. The list avoids jurisdiction-specific obligations, automatic purchases and requests for private account or medical details.

### Before move-in (15)

| Entry | Selection | Priority | Kind | Applies to |
| --- | --- | --- | --- | --- |
| Note existing damage at handover and report it where appropriate | Essential | Before move-in | Task | All |
| Record opening meter readings if you manage the accounts | Optional | Before move-in | Task | All |
| Check that water and power are working at handover | Essential | Before move-in | Task | All |
| Check the alarms provided and find out how to report faults | Essential | Before move-in | Task | All |
| Agree who is bringing what and which purchases to share | Essential | Before move-in | Task | shared, family |
| Arrange access and key collection | **Starter** | Before move-in | Task | All |
| Check what is already provided | **Starter** | Before move-in | Task | All |
| Confirm which household services to set up or transfer | **Starter** | Before move-in | Task | All |
| Arrange transport or help for moving day | Essential | Before move-in | Task | All |
| Moving boxes or reusable containers | Essential | Before move-in | Item | All |
| Packing tape and labels | Optional | Before move-in | Item | All |
| Measure rooms and access routes for large items | Optional | Before move-in | Task | unfurnished |
| Check the condition of supplied furniture | Optional | Before move-in | Task | furnished |
| Find instructions for any appliances provided | Optional | Before move-in | Task | All |
| Arrange help with childcare on moving day | Optional | Before move-in | Task | family |

### First night (11)

| Entry | Selection | Priority | Kind | Applies to |
| --- | --- | --- | --- | --- |
| Keep drinking water and any regular medicines within reach | Essential | First night | Task | All |
| Bedding | **Starter** | First night | Item | All |
| Towels | **Starter** | First night | Item | All |
| Toilet paper | **Starter** | First night | Item | All |
| Basic toiletries | **Starter** | First night | Item | All |
| Pillows | Essential | First night | Item | All |
| An easy first-night meal or snacks | Essential | First night | Item | All |
| Phone charger | Essential | First night | Item | All |
| A change of clothes | Optional | First night | Item | All |
| Children’s first-night essentials bag | Optional | First night | Item | family |
| Arrange a moving-day check-in with someone you trust | Optional | First night | Task | solo |

### Kitchen basics (21)

| Entry | Selection | Priority | Kind | Applies to |
| --- | --- | --- | --- | --- |
| Plates and cutlery | **Starter** | First night | Item | All |
| Cups or glasses | **Starter** | First night | Item | All |
| A pan | **Starter** | First week | Item | All |
| Washing-up liquid or dish soap | **Starter** | First night | Item | All |
| Oven tray | Optional | First week | Item | All |
| Chopping board | Essential | First week | Item | All |
| Kitchen knife | Essential | First week | Item | All |
| Cooking spoon or spatula | Essential | First week | Item | All |
| Tin opener or can opener | Optional | First week | Item | All |
| Colander or sieve | Optional | First week | Item | All |
| Food storage containers | Optional | First week | Item | All |
| Kettle or another way to heat water | Optional | First week | Item | All |
| Microwave, if useful | Optional | Later | Item | unfurnished |
| Measuring jug or cups | Optional | Later | Item | All |
| Mixing bowl | Optional | Later | Item | All |
| Tea towel or dish towel | Essential | First week | Item | All |
| Oven gloves or pot holders | Optional | First week | Item | All |
| Dish sponge or brush | Essential | First night | Item | All |
| Cupboard staples for the first few meals | Optional | First week | Item | All |
| Reusable water bottle | Optional | Later | Item | All |
| Oven-safe baking dish | Optional | Later | Item | All |

### Bathroom and cleaning (16)

| Entry | Selection | Priority | Kind | Applies to |
| --- | --- | --- | --- | --- |
| Basic cleaning supplies | **Starter** | First night | Item | All |
| Rubbish bags or trash bags | **Starter** | First night | Item | All |
| Toilet brush | Optional | First week | Item | All |
| Plunger | Optional | First week | Item | All |
| Bath mat | Optional | First week | Item | All |
| Shower curtain and rings, if needed | Optional | First night | Item | All |
| Hand soap | Essential | First night | Item | All |
| Toothbrush holder | Optional | Later | Item | All |
| Bathroom bin | Optional | First week | Item | All |
| Kitchen rubbish bin or trash can | Optional | First week | Item | All |
| Broom and dustpan | Optional | First week | Item | All |
| Mop and bucket | Optional | First week | Item | All |
| Vacuum cleaner, if needed | Optional | First week | Item | All |
| Cleaning cloths | Optional | First week | Item | All |
| Cleaning gloves | Optional | First week | Item | All |
| Clean surfaces before unpacking | Optional | First night | Task | All |

### Bedroom and living (15)

| Entry | Selection | Priority | Kind | Applies to |
| --- | --- | --- | --- | --- |
| Arrange somewhere to sleep for the first night | Essential | First night | Task | All |
| Mattress or bed frame, if needed | Optional | Later | Item | unfurnished |
| Mattress protector | Optional | First week | Item | All |
| Clothes storage | Optional | First week | Item | unfurnished |
| Clothes hangers | Optional | First week | Item | All |
| Bedside or reading lamp | Optional | First week | Item | All |
| Curtains or blinds, if needed | Optional | First night | Item | All |
| Sofa or seating | Optional | Later | Item | unfurnished |
| Table and chairs | Optional | First week | Item | unfurnished |
| Desk or workspace | Optional | Later | Item | unfurnished |
| Coat hooks or coat rack | Optional | Later | Item | All |
| Doormat | Optional | Later | Item | All |
| Shelves or storage boxes | Optional | Later | Item | All |
| Extension lead or power strip | Optional | First week | Item | All |
| Choose a place for school or childcare items | Optional | First week | Task | family |

### Laundry (7)

| Entry | Selection | Priority | Kind | Applies to |
| --- | --- | --- | --- | --- |
| Laundry basket | Optional | First week | Item | All |
| Laundry detergent | Essential | First week | Item | All |
| Clothes airer or drying rack | Optional | First week | Item | All |
| Clothes pegs or clothespins | Optional | Later | Item | All |
| Iron or clothes steamer | Optional | Later | Item | All |
| A bag for carrying laundry | Optional | First week | Item | All |
| Check laundry facilities and access | Essential | First week | Task | All |

### Practical setup (12)

| Entry | Selection | Priority | Kind | Applies to |
| --- | --- | --- | --- | --- |
| First-aid kit | Essential | First week | Item | All |
| Torch or flashlight | Optional | First night | Item | All |
| Suitable spare light bulbs | Optional | First week | Item | All |
| Basic household tools | Optional | First week | Item | All |
| Tape measure | Optional | Before move-in | Item | All |
| Scissors | Optional | First night | Item | All |
| Spare batteries for devices you bring | Optional | First week | Item | All |
| Choose a place to keep keys | Optional | First night | Task | All |
| Find out who to contact about access and urgent repairs | Essential | Before move-in | Task | All |
| Find where building updates are posted | Optional | First week | Task | All |
| Find out where waste and recycling go | Essential | First week | Task | All |
| Check where deliveries can be left | Optional | First week | Task | All |

### First week (9)

| Entry | Selection | Priority | Kind | Applies to |
| --- | --- | --- | --- | --- |
| Arrange internet if needed | **Starter** | First week | Task | All |
| Update your address where needed | **Starter** | First week | Task | All |
| Plan a first grocery shop | Essential | First week | Task | All |
| Locate nearby shops and transport stops | Optional | First week | Task | All |
| Choose a place for household paperwork | Optional | First week | Task | All |
| List recurring household bills and their due dates | Optional | First week | Task | All |
| Agree how to use shared storage and fridge space | Optional | First week | Task | shared, family |
| Agree who will handle regular household tasks | Optional | First week | Task | shared, family |
| Plan where to keep family schedules and reminders | Optional | First week | Task | family |

## Integration and design handoff

The W04 founder decisions at `3c7dae6` override the earlier design proposal. The print board continues to evolve. The following requirements describe what the design adapter needs from Batch 2. Claude owns the final layouts, page breaks, styling and print implementation.

- **Shared shell.** Use international English with `en-GB` page language. Keep currency visible in step one, advanced controls behind disclosure, focus on the result heading after calculation and announce the result. Make error paths link to the correct fields. Warn before losing meaningful work. Release metadata governs discovery. Keep one contextual app invitation after the result and use the approved new-tab store links.
- **Snapshot.** Pass a clean canonical URL, tool and category names, explicit preparation date or period, ordered groups and row IDs, summary figures, method and privacy line. Preserve literal labels. Format BigInt minor units through the financial core using the ISO currency. Keep the visual mode separate from the data. Supply accessible text equivalents for all bars and statuses. Check that 20 possible members remain distinguishable by name when the eight-colour palette repeats.
- **Calendar.** Provide every date in the selected month, locale week start, stable occurrence IDs, amounts, clamp flags, overdue and paid text and an as-of date. A crowded cell needs an explicit date-linked continuation. The future session adapter reconciles paid marks using bill ID, date, currency and amount across regenerated months. Keep any next payment beyond this month visibly separate from monthly totals.
- **Checklists.** Keep quantity, ownership states, stages, member references, priority and profile fields alongside common task records. Household validation retains only common task fields. Use a distinct empty shopping template request. Printable blank boxes and current-state snapshots must preserve the editable draft. Use generic person labels by default on the responsibility map. Print only the intended notes and fields.
- **Print acceptance.** Exercise colour and ink-saving choices on A4 and US Letter with backgrounds disabled as well as enabled. Check dense dates, long group headings, repeated table headers, long labels, page numbering and the fallback footer. Keep the clean tool URL, local-processing line and readable status text. Exclude promotions and remote media. Batch 2 page-count targets and final layout choices await design review.
- **Checkout.** The public factory receives both approved namespaces. In a combined checkout the test loader imports the two project-relative module trees. On this isolated branch the loader can extract both pinned commits from local Git history. A branch-only clone lacking those objects needs the approved modules or commit history. Agree the final module location with the framework owner before moving either core. W04 records W03 Preview verification as outstanding at that checkpoint. Confirm its current status before starting framework integration.
- **Page weight.** The prototype entry point imports all three catalogues. Measure the shipped JavaScript for each tool before integration. If the build sends unused suggestions to money-only pages, expose separate public catalogue and calculation entry points in the framework handoff.

[Amended specification and acceptance fixtures](w06-p04-batch2-approved.md) · [Public contracts and checkout instructions](../prototypes/batch2-foundations/README.md)
