(() => {
  const records = {
    listings: (() => {
const inventory = [
  {id: 1, sellerName: 'Sample seller', title: '20 ft Used Shipping Container', mode: 'Buy Now', size: '20', condition: 'Used', state: 'WA', city: 'Perth', price: 2850, image: 1},
  {id: 2, sellerName: 'West Coast Container Depot', title: '40 ft High Cube Shipping Container', mode: 'Auction', size: '40', condition: 'Used', state: 'WA', city: 'Fremantle', price: 1900, image: 2, category: 'Specialty', startsAt: '2026-12-05T09:00:00+08:00', closesAt: '2026-12-12T16:00:00+08:00', timeZone: 'Australia/Perth'},
  {id: 3, sellerName: 'Sample seller', title: '20 ft Site Storage Container', mode: 'Hire', size: '20', condition: 'Used', state: 'NSW', city: 'Sydney', price: 42, image: 3},
  {id: 4, sellerName: 'Sample seller', title: '20 ft One-Trip Shipping Container', mode: 'Buy Now', size: '20', condition: 'New / one-trip', state: 'VIC', city: 'Melbourne', price: 5150, image: 4},
  {id: 5, sellerName: 'Jordan P.', title: '20 ft General Purpose Container', mode: 'Auction', size: '20', condition: 'Used', state: 'QLD', city: 'Brisbane', price: 1250, image: 3, startsAt: '2026-12-05T09:00:00+10:00', closesAt: '2026-12-13T15:00:00+10:00', timeZone: 'Australia/Brisbane'},
  {id: 6, sellerName: 'Sample seller', title: '40 ft High Cube Storage Container', mode: 'Hire', size: '40', condition: 'Used', state: 'WA', city: 'Perth', price: 70, image: 2, category: 'Specialty'},
  {id: 7, sellerName: 'Regional Container Supply', title: '20 ft Side Opening Shipping Container', mode: 'Auction', size: '20', condition: 'Used', state: 'WA', city: 'Kwinana', price: 1750, category: 'Specialty', startsAt: '2026-12-08T10:00:00+08:00', closesAt: '2026-12-15T16:00:00+08:00', timeZone: 'Australia/Perth'},
  {id: 8, sellerName: 'Regional Container Supply', title: '40 ft Refrigerated Shipping Container', mode: 'Auction', size: '40', condition: 'Used', state: 'VIC', city: 'Melbourne', price: 4800, category: 'Specialty', startsAt: '2026-12-09T10:00:00+11:00', closesAt: '2026-12-16T16:00:00+11:00', timeZone: 'Australia/Melbourne'},
  {id: 9, sellerName: 'Regional Container Supply', title: '20 ft Double Door Shipping Container', mode: 'Auction', size: '20', condition: 'Used', state: 'NSW', city: 'Newcastle', price: 1650, category: 'Specialty', startsAt: '2026-12-05T10:00:00+11:00', closesAt: '2026-12-12T16:00:00+11:00', timeZone: 'Australia/Sydney'},
  {id: 10, sellerName: 'Regional Container Supply', title: '20 ft Dangerous Goods Storage Container', mode: 'Auction', size: '20', condition: 'Used', state: 'WA', city: 'Perth', price: 2300, category: 'Specialty', startsAt: '2026-12-10T10:00:00+08:00', closesAt: '2026-12-17T16:00:00+08:00', timeZone: 'Australia/Perth'},
  {id: 11, sellerName: 'Regional Container Supply', title: '40 ft Flat Rack Container', mode: 'Auction', size: '40', condition: 'Used', state: 'QLD', city: 'Brisbane', price: 1850, category: 'Specialty', startsAt: '2026-12-05T10:00:00+10:00', closesAt: '2026-12-14T16:00:00+10:00', timeZone: 'Australia/Brisbane'},
  {id: 12, sellerName: 'Regional Container Supply', title: '20 ft Open Top Shipping Container', mode: 'Auction', size: '20', condition: 'Used', state: 'SA', city: 'Adelaide', price: 1800, category: 'Specialty', startsAt: '2026-12-11T10:00:00+10:30', closesAt: '2026-12-18T16:00:00+10:30', timeZone: 'Australia/Adelaide'},
  {id: 13, sellerName: 'Regional Container Supply', title: '20 ft ISO Tank Container', mode: 'Auction', size: '20', condition: 'Used', state: 'VIC', city: 'Melbourne', price: 3500, category: 'Specialty', startsAt: '2026-12-12T10:00:00+11:00', closesAt: '2026-12-19T16:00:00+11:00', timeZone: 'Australia/Melbourne'}
];
  return inventory;
    })(),
    carriers: (() => {
const carriers = [
  { id: 'westline', featured: true, companyType: "Asset-based carrier", origins: "Fremantle Port, Kwinana, Fremantle, WA", destinations: "Welshpool, Kwinana, Perth metro, WA", shipments: ["Port-to-site", "Depot transfers"], freight: ["Empty containers", "Loaded containers", "High cube containers"], fleet: 8, mark: 'WL', name: 'Westline Container Haulage', town: 'Fremantle', state: 'WA', coverage: 'Fremantle Port, Kwinana and Perth metro', color: 'blue', photo: 0, services: ['Port pickup', 'Site delivery', 'Empty returns'], equipment: ['Sidelifter', 'Skel trailer'], sizes: ['20 ft', '40 ft'], overview: 'Handles port-to-site delivery, depot transfers and empty dehire runs across the Perth metro area. A sidelifting truck can place compatible containers at ground level where the site has enough room.', notes: 'Provide the terminal, release window and nominated empty return depot. For ground placement, include the access width and any overhead obstructions.', route: 'Fremantle Port to Welshpool', example: 'A 40 ft high cube delivered to a warehouse with ground placement, followed by empty return to a nominated depot.' },
  { id: 'swan', featured: true, companyType: "Asset-based carrier", origins: "Welshpool, Perth metro, WA", destinations: "Mandurah, Swan Valley, Peel, Perth metro, WA", shipments: ["Depot transfers", "Site-to-site"], freight: ["Empty containers", "Loaded containers"], fleet: 5, mark: 'SC', name: 'Swan City Container Moves', town: 'Welshpool', state: 'WA', coverage: 'Perth metro, Swan Valley and Peel', color: 'green', photo: 1, services: ['Site delivery', 'Empty returns'], equipment: ['Tilt tray', 'Sidelifter'], sizes: ['10 ft', '20 ft', '40 ft'], overview: 'A metro and regional carrier profile for storage container moves between commercial yards, homes and worksites.', notes: 'Mention whether the ground is paved, whether the drop is inside a gate and whether the site has space for a tilt tray.', route: 'Welshpool to Mandurah', example: 'An empty 20 ft storage container collected from a depot and placed at a worksite.' },
  { id: 'southern', featured: true, companyType: "Asset-based carrier", origins: "Port of Melbourne, Melbourne, VIC", destinations: "Truganina, western Melbourne, VIC", shipments: ["Port-to-site", "Depot transfers"], freight: ["Empty containers", "Loaded containers", "High cube containers"], fleet: 12, mark: 'ST', name: 'Southern Terminal Transport', town: 'Truganina', state: 'VIC', coverage: 'Port of Melbourne and western Melbourne', color: 'orange', photo: 3, services: ['Port pickup', 'Site delivery', 'Empty returns'], equipment: ['Skel trailer', 'Sidelifter'], sizes: ['20 ft', '40 ft'], overview: 'Illustrates a port carrier offering container collection, scheduled warehouse delivery and return to a shipping line depot.', notes: 'Include the pickup terminal, delivery slot and whether the destination can unload a container from a skeletal trailer.', route: 'Port of Melbourne to Truganina', example: 'A 20 ft import container transferred from the port to a warehouse, then returned empty.' },
  { id: 'harbour', companyType: "Transport broker", origins: "Port Botany, Sydney, NSW", destinations: "Western Sydney, Greater Sydney, NSW, VIC, QLD", shipments: ["Port-to-site", "Interstate"], freight: ["Empty containers", "Loaded containers", "High cube containers"], fleet: 10, mark: 'HL', name: 'Harbour Lane Logistics', town: 'Botany', state: 'NSW', coverage: 'Port Botany and Greater Sydney', color: 'purple', photo: 2, services: ['Port pickup', 'Site delivery', 'Interstate haulage'], equipment: ['Skel trailer', 'Flatbed'], sizes: ['20 ft', '40 ft'], overview: 'A Sydney carrier example for port collections, depot transfers and long-distance container freight.', notes: 'Share estimated loaded weight, availability date and the loading equipment at each end when requesting a quote.', route: 'Port Botany to Western Sydney', example: 'A loaded 40 ft container moved from the terminal to a distribution centre with its own handling equipment.' },
  { id: 'coastway', companyType: "Asset-based carrier", origins: "Port of Brisbane, Lytton, Brisbane, QLD", destinations: "Yatala, Brisbane metro, Gold Coast, QLD", shipments: ["Port-to-site", "Depot transfers"], freight: ["Empty containers", "Loaded containers", "High cube containers"], fleet: 7, mark: 'CW', name: 'Coastway Container Freight', town: 'Lytton', state: 'QLD', coverage: 'Port of Brisbane, Brisbane metro and Gold Coast', color: 'blue', photo: 3, services: ['Port pickup', 'Site delivery', 'Empty returns'], equipment: ['Sidelifter', 'Skel trailer'], sizes: ['20 ft', '40 ft'], overview: 'A southeast Queensland carrier example for wharf collection, delivery to local businesses and empty container returns.', notes: 'Specify whether you need a live unload, ground placement or return on a later date.', route: 'Port of Brisbane to Yatala', example: 'A 40 ft high cube placed at a commercial site for unloading and collected later for empty return.' },
  { id: 'spencer', companyType: "Asset-based carrier", origins: "Wingfield, Adelaide metro, SA", destinations: "Murray Bridge, regional South Australia, SA", shipments: ["Site-to-site", "Interstate"], freight: ["Empty containers", "Loaded containers"], fleet: 4, mark: 'SY', name: 'Spencer Yard Transport', town: 'Wingfield', state: 'SA', coverage: 'Adelaide metro and regional South Australia', color: 'green', photo: 2, services: ['Site delivery', 'Interstate haulage'], equipment: ['Tilt tray', 'Flatbed'], sizes: ['10 ft', '20 ft', '40 ft'], overview: 'A sample depot-to-site carrier for storage containers, regional pickups and transfers between Australian freight yards.', notes: 'Provide both site addresses and describe any unsealed road access or tight turns before ground placement.', route: 'Wingfield to Murray Bridge', example: 'Two empty 20 ft containers collected from a yard and delivered to a regional site.' }
];
  return carriers;
    })(),
    brokers: (() => {
const brokers = [
  {
    "id": "shoreline",
    "commodities": ["Consumer goods", "Retail stock", "Building materials"],
    "mark": "SK",
    "name": "Shoreline Customs Services",
    "town": "Fremantle",
    "state": "WA",
    "color": "blue",
    "featured": true,
    "services": [
      "Customs clearance",
      "Sea freight",
      "Quarantine and biosecurity",
      "Import documentation"
    ],
    "coverage": "Port and depot clearance support for Perth-bound sea freight.",
    "companyType": "Customs brokerage",
    "route": "China to Fremantle",
    "example": "An Australian retailer imports a 20 ft container of packaged goods from Shenzhen. The example request includes the commercial invoice, packing list and expected arrival so the broker can price clearance and any inspection coordination.",
    "notes": "Send the commercial invoice and packing list if available. Include the shipment’s arrival port, estimated arrival date, and any timber packaging or other details relevant to biosecurity.",
    "about": [
      "Shoreline Customs Services is an example Fremantle brokerage for importers who already have sea freight booked and need help getting their shipment cleared. The sample profile covers container imports arriving at Fremantle and documentation support for businesses in Perth and regional WA.",
      "For a typical sea freight enquiry, share what you’re importing, the export country, the planned arrival date and whether the shipment is a full container or a shared shipment. A broker can use these details to identify the paperwork to review and explain which clearance, inspection or coordination fees are included in the quote."
    ],
    "photo": 0
  },
  {
    "id": "gateway",
    "commodities": ["Electronics", "Machinery and equipment", "Consumer goods"],
    "mark": "GC",
    "name": "Gateway Customs Advisory",
    "town": "Mascot",
    "state": "NSW",
    "color": "green",
    "featured": true,
    "services": [
      "Customs clearance",
      "Sea freight",
      "Freight forwarding",
      "Tariff classification",
      "Port-to-door service"
    ],
    "coverage": "Customs documentation and classification support for Sydney importers.",
    "companyType": "Freight forwarder with customs services",
    "route": "China to Port Botany",
    "example": "A Sydney business compares freight and clearance for a shared sea freight shipment from Ningbo, with final delivery to a warehouse in western Sydney.",
    "notes": "Include the supplier pickup city, package dimensions, shipment weight and the final delivery postcode. Specify whether you need port charges, clearance and local delivery included.",
    "about": [
      "Gateway Customs Advisory illustrates an import provider that coordinates sea freight and customs clearance for Sydney customers. A quote can cover the overseas shipment, destination handling and delivery arrangements, depending on the services selected.",
      "For a shipment that has not been booked, include the origin, freight dimensions, shipment weight and Australian delivery address. For freight already in transit, add the carrier booking or bill of lading reference when available. Ask the provider to itemise freight, clearance and local delivery so quotes are comparable."
    ],
    "photo": 1
  },
  {
    "id": "southern-broker",
    "commodities": ["Furniture", "Building materials", "Consumer goods"],
    "mark": "SB",
    "name": "Southern Cross Brokerage",
    "town": "Port Melbourne",
    "state": "VIC",
    "color": "orange",
    "featured": true,
    "services": [
      "Customs clearance",
      "Sea freight",
      "Import documentation",
      "Quarantine and biosecurity"
    ],
    "coverage": "Import entry and container shipment support for Melbourne businesses.",
    "companyType": "Customs brokerage",
    "route": "Vietnam to Melbourne",
    "example": "A furniture importer requests clearance for a full container and asks what documentation is needed for the goods and their packaging.",
    "notes": "Include the supplier invoice, the material description, packaging details and the expected discharge terminal if known.",
    "about": [
      "Southern Cross Brokerage is a sample Melbourne customs broker for full and shared sea freight shipments. It illustrates import declaration support, the review of supplier documents, and coordination when a shipment requires additional biosecurity attention.",
      "Tell the broker the product and packaging materials, shipment origin, arrival port and when the freight is expected. For furniture and similar goods, clear product descriptions and packaging details help the provider understand what to include in its estimate."
    ],
    "photo": 2
  },
  {
    "id": "river",
    "commodities": ["Automotive parts", "Machinery and equipment"],
    "mark": "RC",
    "name": "River City Customs Desk",
    "town": "Brisbane",
    "state": "QLD",
    "color": "purple",
    "featured": false,
    "services": [
      "Customs clearance",
      "Tariff classification",
      "Import documentation"
    ],
    "coverage": "Import declaration and goods classification support for Queensland customers.",
    "companyType": "Customs brokerage",
    "route": "China to Brisbane",
    "example": "A parts importer requests a quote to review product descriptions and clear repeat shipments through Brisbane.",
    "notes": "List the individual products, materials and intended uses. Include prior shipment references if the job repeats.",
    "about": [
      "River City Customs Desk is a sample Brisbane brokerage for businesses that need help with import declarations and product classification. Its example work includes repeat sea shipments where multiple products appear on a single packing list.",
      "Give the broker a description of each product, its material and what it is used for. If you are switching brokers or planning a repeat delivery, mention prior shipments and the expected frequency so providers can price the work appropriately."
    ],
    "photo": 3
  },
  {
    "id": "gulf",
    "commodities": ["Consumer goods", "Retail stock", "Machinery and equipment"],
    "mark": "GI",
    "name": "Gulf Import Clearance",
    "town": "Port Adelaide",
    "state": "SA",
    "color": "blue",
    "featured": false,
    "services": [
      "Customs clearance",
      "Sea freight",
      "Freight forwarding",
      "Port-to-door service"
    ],
    "coverage": "Sea freight documentation and container clearance support in Adelaide.",
    "companyType": "Freight forwarder with customs services",
    "route": "Malaysia to Port Adelaide",
    "example": "An Adelaide supplier requests a door delivery quote for palletised freight already scheduled to arrive at Port Adelaide.",
    "notes": "Provide the destination postcode, cargo dimensions and weight, and whether the receiver needs unloading assistance.",
    "about": [
      "Gulf Import Clearance is a sample South Australian provider offering sea freight and customs coordination for Adelaide-bound shipments. It illustrates how importers can request both clearance and local delivery when they need the freight moved beyond the port.",
      "For door delivery, provide the final address, freight dimensions and handling requirements. If a supplier has already arranged the international freight, say who is handling the shipment and which services you still need."
    ],
    "photo": 0
  }
];
  return brokers;
    })(),
    inspectors: (() => {
  const equipment = ['Standard dry container', 'High cube', 'Refrigerated', 'Open top / flat rack', 'ISO tank', 'Other'];
  const services = ['Pre-purchase photo report', 'On-hire / off-hire condition survey', 'Damage and repair assessment', 'Shipping / CSC survey', 'Other'];
  const providers = [
    {id: 'westport', name: 'Westport Container Surveys', mark: 'WS', color: 'blue', town: 'Fremantle', state: 'WA', coverage: 'Fremantle, Bibra Lake and Perth metro depots', services: [services[0], services[2]], equipment: equipment.slice(0, 2), attendance: ['Depot visit', 'Mobile site visit'], featured: true, photo: 0, example: 'A remote buyer requests a 40 ft high cube report before bidding. The inspector photographs the unit number, doors, seals and floor, and records visible floor damage and areas the depot cannot make accessible.'},
    {id: 'banksia', name: 'Banksia Intermodal Inspection', mark: 'BI', color: 'green', town: 'Welshpool', state: 'WA', coverage: 'Welshpool, Kewdale and eastern Perth yards', services: [services[0], services[1]], equipment: equipment.slice(0, 3), attendance: ['Depot visit', 'Mobile site visit'], featured: true, photo: 1, example: 'A hire fleet needs matching condition records at delivery and collection. The sample report uses container IDs and dated photos to help compare wear and damage across both visits.'},
    {id: 'botany', name: 'Botany Box Surveys', mark: 'BB', color: 'orange', town: 'Botany', state: 'NSW', coverage: 'Port Botany and Sydney depots', services: [services[0], services[2], services[3]], equipment: [equipment[0], equipment[1], equipment[3]], attendance: ['Depot visit'], featured: true, photo: 2, example: 'A fleet manager asks for a damaged door frame to be documented. The inspector records the visible condition and identifies what needs further assessment before a separate shipping survey can proceed.'},
    {id: 'western-yards', name: 'Western Yards Container Reports', mark: 'WY', color: 'blue', town: 'Truganina', state: 'VIC', coverage: 'Western Melbourne and nearby container parks', services: [services[0], services[1]], equipment: equipment.slice(0, 2), attendance: ['Depot visit'], photo: 3, example: 'A buyer compares two 20 ft storage containers. Each report records the serial number, door operation, visible corrosion and floor condition so the findings stay tied to the right unit.'},
    {id: 'rivergate', name: 'Rivergate Container Assessment', mark: 'RA', color: 'green', town: 'Hemmant', state: 'QLD', coverage: 'Port of Brisbane and Brisbane bayside', services: [services[1], services[2], services[3]], equipment: equipment.slice(0, 4), attendance: ['Depot visit', 'Mobile site visit'], photo: 0, example: 'A freight customer requests a condition report for a refrigerated container. The sample scope documents visible damage and clarifies whether a separate machinery test is required.'}
  ];
  return providers;
    })()
  };
  const lots = {
    2: {
      increment: 50,
      type: 'High cube',
      seller: {name: 'West Coast Container Depot', type: 'Business seller', location: 'Fremantle, WA', about: 'A sample depot listing its own used container stock. Inspections and loading arrangements are by appointment with the seller.'},
      reserve: {status: 'Reserve not met', disclosedAmount: 2100},
      activity: {views: 128, watchers: 9},
      finish: 'Charcoal grey',
      description: 'A used 40 ft high cube shipping container with double doors and a plywood floor. The taller profile gives you extra internal clearance for storage. Inspect the door seals, flooring and roof before deciding whether it suits your intended use.',
      condition: 'Sample condition notes show light surface marks and ordinary wear from use. The photos are illustrative.',
      pickup: 'Fremantle depot pickup by appointment. Confirm truck access and whether the depot can load your vehicle before arranging collection.',
      steps: [0, 50, 100]
    },
    5: {
      increment: 25,
      type: 'General purpose',
      seller: {name: 'Jordan P.', type: 'Private seller', location: 'Brisbane, QLD', about: 'A sample private owner selling a container they previously used for storage. The seller coordinates access and collection with the buyer.'},
      reserve: {status: 'No reserve'},
      activity: {views: 74, watchers: 4},
      finish: 'Terracotta',
      description: 'A used 20 ft general purpose shipping container with full-width double doors. The compact footprint can suit trade storage or a worksite where a 40 ft container would take up too much space.',
      condition: 'Sample condition notes show cosmetic scuffing and wear around the doors and floor. The photos are illustrative.',
      pickup: 'Brisbane depot pickup by appointment. Confirm loading arrangements and delivery costs before booking a truck.',
      steps: [0, 25, 50]
    }
  };
  const specialtyLots = {
    7: ['Side opening', 'Blue', 'Full-length side doors make it easier to access stock without working through one end. Check the locks, hinges and door alignment.'],
    8: ['Refrigerated', 'White', 'Used insulated container with a refrigeration unit. Ask the seller for service records and a separate machinery inspection.'],
    9: ['Double door', 'Green', 'Doors at both ends allow access from either side of the site. Ask which doors can be opened during inspection.'],
    10: ['Dangerous goods storage', 'Yellow', 'Ventilated specialty storage unit. Confirm its condition and suitability for your intended use with an appropriate inspector.'],
    11: ['Flat rack', 'Grey', 'Open-sided equipment with end frames and a flat deck. Check the deck, tie-down points and pickup requirements.'],
    12: ['Open top', 'Brown', 'Open-top unit suitable for loading from above where appropriate. Ask the seller whether a cover and roof bows are included.'],
    13: ['ISO tank', 'White tank, blue frame', 'Tank within a steel frame. Request details on the previous cargo, cleaning records and current inspection documentation.']
  };
  const auctionPhotos = {
    2: [['stock-photo p2', 'Exterior of the charcoal high cube'], ['auction-photo shot-0', 'Double doors on the charcoal high cube'], ['auction-photo shot-1', 'Interior and floor of the charcoal high cube']],
    5: [['stock-photo p3', 'Exterior of the terracotta general purpose container'], ['auction-photo shot-2', 'Double doors on the terracotta container'], ['auction-photo shot-3', 'Interior and floor of the terracotta container']],
    ...Object.fromEntries(['side-opening container', 'refrigerated container', 'double-door container', 'dangerous goods storage container', 'flat rack', 'open top container', 'ISO tank'].map((type, index) => [
      index + 7, ['First view', 'Second view'].map((angle, view) => [`specialty-photo specialty-photo-${index * 2 + view}`, `${angle} of the ${type}`])
    ]))
  };
  const basePhotos = Object.fromEntries(Object.entries(auctionPhotos).map(([id,photos])=>[id,photos.map(photo=>[...photo])]));
  const auctionLotNumber = id => ({2: 'SCM-0042', 5: 'SCM-0056'}[id] || `CJ-${String(id).padStart(4, '0')}`);
  const brokerPhotos = [
    'Container berths and cranes at an Australian port',
    'Logistics professional reviewing freight documentation',
    'Depot worker checking a container seal',
    'Logistics staff walking beside containers at a depot'
  ];
  const carrierPhotos = [
    'Prime mover hauling a blue container along an industrial road',
    'Sidelifter working beside an orange shipping container at a depot',
    'Container truck hauling a light grey unit on an open highway',
    'Blue prime mover with a red container at a port yard'
  ];
  const carrierAbout = {
    "swan": [
      "Swan City Container Moves is a sample carrier based in Welshpool, with a service area covering Perth metro, the Swan Valley and Peel. Its focus is moving storage containers between depots, industrial yards, commercial properties and worksites. Typical jobs include delivering a container to a builder for temporary storage, relocating a workshop container between business premises, and collecting a unit when a project finishes.",
      "The profile covers 10 ft, 20 ft and 40 ft containers. Smaller units may be suitable for a tilt tray, while a sidelifter is an option when the container needs to be placed at ground level beside the truck. The right setup depends on the container size and weight, how the driver can approach the site, and whether lifting equipment is available at pickup or delivery. The carrier would confirm the equipment for each move before quoting.",
      "Site access can make a difference to the quote. For a residential or semi-rural delivery, describe the driveway, gate width, turning room and intended placement. For a commercial site, include operating hours, loading zones and any site induction requirements. A photo of the approach and drop area can help the carrier decide whether the truck can complete the delivery or whether different equipment is needed. If the surface is unsealed, sloping or recently disturbed, mention it in the request.",
      "Swan City’s example jobs include a Welshpool-to-Mandurah depot delivery and local moves for businesses in the Swan Valley. For a depot collection, include the collection reference, the address and when the container will be ready. For a yard-to-yard move, identify a contact at both sites and explain who can load or unload. If the container is loaded, state what it contains and provide the estimated total weight so the carrier can assess the move.",
      "The profile also includes empty returns. When a hire or shipping line container needs to go back after unloading, provide the required return depot, who issued the return instructions, and any deadline you’ve been given. A request can cover delivery and a separate return trip. Ask the carrier to show each stage in the quote so you can compare the price and timing with other providers.",
      "When requesting a quote, start with the full pickup and delivery addresses, container size, preferred dates, and whether the container is empty or loaded. Add any access notes and say whether you need ground placement. If the dates are flexible, provide a window. Those details give the carrier a clearer picture of the job and help you check what the proposed price includes."
    ],
    "westline": [
      "Westline Container Haulage is a sample carrier based in Fremantle. Its example work covers 20 ft and 40 ft container moves between Fremantle Port, Kwinana depots and Perth industrial sites. A typical job starts at a terminal or depot, continues to a warehouse or customer site, and ends with a separate empty return when the container is ready.",
      "This profile includes skeletal trailers for terminal and depot transfers and sidelifting equipment for ground placement. A skeletal trailer can suit sites with their own unloading equipment. A sidelifter can suit sites where the container needs to come off beside the truck. Before requesting either setup, explain what the site can handle and whether there are gates, overhead lines or tight turns.",
      "For a port pickup, share the terminal name, the expected release window, container size, loaded weight and any appointment or reference you have. Include delivery hours and whether the site needs the unit grounded, unloaded while the driver waits, or collected later. If the unit must go back to a shipping line depot, provide the named depot and return deadline separately.",
      "The featured sample job runs from Fremantle Port to Welshpool for a loaded high cube container. The customer needs ground placement at a warehouse and a second trip to return the empty unit. A comparable quote should show those legs, identify the equipment proposed and explain whether waiting or additional handling attracts a separate charge."
    ],
    "southern": [
      "Southern Terminal Transport is a sample Melbourne carrier based in Truganina. Its profile focuses on 20 ft and 40 ft container collection from the Port of Melbourne and delivery to western-suburbs warehouses, distribution centres and container yards. It also covers empty returns and short transfers between local depots.",
      "A warehouse delivery can be planned around a booked unloading slot, while a depot transfer often depends on collection and gate-in hours. Share both windows, the terminal or yard name and contact instructions. If the container needs to be placed on the ground, describe the space beside the truck and any obstructions at the drop point.",
      "The sample fleet includes sidelifting equipment and skeletal trailers. Indicate whether the receiver has equipment to take the container off the trailer or needs the driver to handle placement. For a live unload, state the expected duration and what arrangements are in place if the site cannot unload immediately.",
      "The example lane goes from the Port of Melbourne to Truganina with a 20 ft loaded import unit. The request covers terminal collection, timed warehouse delivery and empty return. Include the shipment availability date, approximate loaded weight and nominated return depot so carriers can price the full sequence."
    ],
    "harbour": [
      "Harbour Lane Logistics is a sample transport broker based in Botany. Its profile illustrates how a broker can arrange 20 ft and 40 ft container movements through carrier partners. Example routes include Port Botany to Greater Sydney, transfers between Sydney freight yards and selected interstate lanes into Victoria and Queensland.",
      "For port-to-warehouse work, include the pickup terminal, availability date, destination and handling requirements. For an interstate transfer, provide the actual pickup and delivery addresses, the preferred date window and the expected loaded weight. This helps the broker check whether the job can use a direct service or needs coordination across more than one leg.",
      "The sample equipment includes skeletal trailers and flatbeds. The right vehicle depends on whether the container is loaded, how it will be secured and who can handle it at each end. Tell the broker if one site lacks unloading equipment or needs a specific vehicle to enter the premises.",
      "The profile’s example job is a loaded 40 ft container from Port Botany to a Western Sydney distribution centre with its own handling equipment. In a real quote, check which carrier will perform the move, what transport legs are included, and what happens if port release or site timing changes."
    ],
    "coastway": [
      "Coastway Container Freight is a sample Lytton carrier with a service area covering the Port of Brisbane, Brisbane metro and the Gold Coast. Its example work includes wharf collections, deliveries to commercial sites, depot transfers and empty returns for 20 ft and 40 ft containers.",
      "Containers collected at the port may be unloaded while the truck waits or left at the customer’s site for later unloading. Let the carrier know which arrangement you need and whether the site can take a skeletal trailer or requires a sidelifter. Include the delivery address, available placement area and the hours the site can receive the truck.",
      "The example route from the Port of Brisbane to Yatala involves a high cube container that is placed at ground level. After unloading, the carrier returns the empty container to a nominated depot. These can be quoted as separate stages, especially if unloading takes place across several days or the return depot may change.",
      "A request should give the container size, expected weight, port or depot reference, delivery contact instructions and the time window for each leg. If the delivery site has restricted truck access or requires an induction, include those details when comparing quotes. For empty returns, include the depot name and the date by which the unit must be back."
    ],
    "spencer": [
      "Spencer Yard Transport is a sample carrier based in Wingfield. Its profile covers depot-to-site moves in Adelaide, deliveries to regional South Australia and selected interstate container transfers. Typical requests include moving empty storage units, transferring containers between freight yards and delivering equipment containers to commercial or rural sites.",
      "The sample fleet offers tilt trays and flatbeds for 10 ft, 20 ft and 40 ft work. A flatbed transfer can suit a destination with its own lifting equipment. Whether a tilt tray is suitable for ground placement depends on the dimensions, weight, and available approach and unloading area.",
      "For a regional delivery, describe the last part of the route. Include any unsealed road, narrow gate, low branch, steep driveway or limited turn-around area. Give the driver a clear site contact and let the carrier know if the placement location is away from the main driveway.",
      "The sample lane from Wingfield to Murray Bridge shows two empty 20 ft containers leaving the same yard for one destination. A request would include the collection times, how both containers should be positioned and whether the quoted price covers separate trips. If there’s some flexibility over the delivery date, provide a window so the carrier can check its schedule."
    ]
  };
  const sampleReviews = [
    { author: 'Mia R.', rating: 5, date: '2026-11-22', title: 'Easy to plan the pickup', text: 'The dispatcher confirmed the collection window the day before and called when the driver was on the way.', topics: ['Communication', 'On-time pickup'] },
    { author: 'Ben T.', rating: 5, date: '2026-11-09', title: 'Careful container placement', text: 'The driver checked the access and placement area with us before unloading. The unit landed exactly where we needed it.', topics: ['Site delivery', 'Careful handling'] },
    { author: 'Leah P.', rating: 4, date: '2026-10-18', title: 'Clear quote and helpful updates', text: 'The quote explained the pickup and delivery charges. Our collection window moved, and the office kept us updated.', topics: ['Clear pricing', 'Communication'] },
    { author: 'Aaron M.', rating: 5, date: '2026-09-30', title: 'Smooth handover at the site', text: 'The carrier coordinated the pickup and gave our warehouse team enough notice to clear the unloading area.', topics: ['Site delivery', 'On-time pickup'] },
    { author: 'Nina S.', rating: 4, date: '2026-09-12', title: 'Helpful with a tight access point', text: 'The team asked about gate width before booking and explained what the driver needed on arrival.', topics: ['Careful handling', 'Communication'] }
  ];
  const brokerReviews = [
    {author: 'Priya S.', rating: 5, date: '2026-11-24', title: 'Clear checklist for our first import', text: 'We knew which supplier documents to provide and who to contact before the container arrived.', topics: ['Documentation', 'Communication']},
    {author: 'Mark T.', rating: 5, date: '2026-11-11', title: 'Costs were easy to compare', text: 'The quote showed clearance, destination handling and delivery as separate items.', topics: ['Clear pricing', 'Sea freight']},
    {author: 'Anita D.', rating: 4, date: '2026-10-26', title: 'Useful updates during clearance', text: 'The broker explained what was still needed and gave us an update when the paperwork was ready.', topics: ['Customs clearance', 'Communication']},
    {author: 'Joel P.', rating: 5, date: '2026-10-08', title: 'Helpful with shipment paperwork', text: 'The team flagged a missing product description early so we could get the invoice corrected.', topics: ['Documentation', 'Customs clearance']},
    {author: 'Fiona W.', rating: 5, date: '2026-09-19', title: 'Good handover to our transport team', text: 'We had the arrival and release information in time to arrange the next leg.', topics: ['Sea freight', 'Communication']}
  ];
  const inspectorPhotos = ['Illustrative container doors and exterior', 'Illustrative container interior and floor', 'Illustrative container door condition', 'Illustrative interior condition'];
  const inspectorReviews = [
      {initial: 'AM', rating: 5, type: 'Photo report', quote: 'The photos showed the floor damage clearly and helped us decide before bidding.'},
      {initial: 'RT', rating: 5, type: 'Depot visit', quote: 'The report had the correct container number and explained which surfaces the depot could make accessible.'},
      {initial: 'JS', rating: 4, type: 'Photo report', quote: 'The notes made it easy to compare the two units we were considering.'}
    ];

  const specLabels = {colour:'Colour',doors:'Doors',floor:'Floor',grade:'Grade',age:'Age',gst:'GST',availability:'Availability',billing:'Billing',bond:'Bond'};
  function specsOf(content) {
    const own = content || {};
    const list = key => { try { const value = JSON.parse(own[key] || '[]'); return Array.isArray(value) ? value : []; } catch { return []; } };
    return {...Object.fromEntries(Object.keys(specLabels).filter(key=>own[key]).map(key=>[key,own[key]])),features:list('features'),handling:list('handling'),terms:list('terms')};
  }
  const escapeHtml = value => String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  function specRows(specs) {
    return Object.keys(specLabels).filter(key=>specs[key]).map(key=>`<div><dt>${specLabels[key]}</dt><dd>${escapeHtml(specs[key])}</dd></div>`).join('');
  }
  function specChips(specs,termsTitle) {
    const chips = (title,items) => items.length ? `<h3>${title}</h3><ul class="listing-chips">${items.map(item=>`<li>${escapeHtml(item)}</li>`).join('')}</ul>` : '';
    return chips('Features',specs.features) + chips('Delivery, pickup and access',specs.handling) + chips(termsTitle,specs.terms);
  }

  function auctionInfo(item) {
  const [type, finish, description] = specialtyLots[item.id] || [];
  const lot = lots[item.id] || {
    increment: 50, type, finish, description,
    seller: {name: 'Regional Container Supply', type: 'Business seller', location: `${item.city}, ${item.state}`, about: 'An illustrative supplier profile for a specialty container auction.'},
    reserve: {status: 'No reserve'}, activity: {views: 0, watchers: 0},
    condition: 'Illustrative lot and photos. Confirm the actual condition and what is included with the seller.',
    pickup: `Pickup by appointment in ${item.city}. Confirm access and loading requirements with the seller.`,
    steps: []
  };
    return {
      ...lot,
      type:item.content?.kind || lot.type,
      activity:{views:Number(item.content?.views ?? lot.activity.views),watchers:Number(item.content?.watchers ?? lot.activity.watchers)},
      finish:item.content?.colour || lot.finish,
      increment:Number(item.content?.increment) || lot.increment,
      steps:item.content?.bidCount!==undefined ? Array.from({length:Number(item.content.bidCount)},(_,index)=>index*(Number(item.content?.increment) || lot.increment)) : lot.steps,
      seller:{...lot.seller,...(item.content?.sellerType ? {type:item.content.sellerType} : {}),...(item.content?.sellerLocation ? {location:item.content.sellerLocation} : {}),...(item.content?.sellerAbout ? {about:item.content.sellerAbout} : {})},
      reserve:{...lot.reserve,...(item.content?.reserveAmount ? {status:lot.reserve.status==='No reserve'?'Reserve not met':lot.reserve.status,disclosedAmount:Number(item.content.reserveAmount)} : {}),...(item.content?.reserveStatus ? {status:item.content.reserveStatus} : {})},
      specs:specsOf(item.content),
      description:item.content?.description || lot.description,
      condition:item.content?.conditionNotes || lot.condition,
      pickup:item.content?.pickup || lot.pickup
    };
  }

  function fixedInfo(item) {
    return {
      hireTerm:item.mode==='Hire'?(item.content?.hireTerm || '4 weeks'):'',
      kind:item.content?.kind || '',
      specs:specsOf(item.content),
      description:item.content?.description || (item.mode==='Hire'
        ? 'This sample shows a container offered for temporary storage. Ask the supplier about availability, the hire period and any fees for delivery and collection.'
        : 'This sample shows a container for sale at a fixed price. Ask the seller about the door seals, flooring, roof condition and any delivery charges before buying.'),
      pickup:item.content?.pickup || 'Confirm access, loading and delivery directly with the provider before arranging collection or placement.'
    };
  }

  function directoryGallery(group,record) {
    if (record.content?.gallery) return JSON.parse(record.content.gallery);
    if(record.live) return [];
    const photos = directoryInfo(group,record).photos.map((label,stock)=>({stock,label}));
    const first = record.photo || 0;
    return [...photos.slice(first,first+1),...photos.filter((_,index)=>index!==first)];
  }

  function showDirectoryPhoto(node,photo,stockClass) {
    node.style.backgroundImage='';
    node.style.backgroundSize='';
    node.style.backgroundPosition='';
    const requestId=String((Number(node.dataset.photoRequest)||0)+1);
    node.dataset.photoRequest=requestId;
    if(node.dataset.objectUrl) {
      URL.revokeObjectURL(node.dataset.objectUrl);
      delete node.dataset.objectUrl;
    }
    if(photo.stock!=null) { node.classList.add(stockClass+photo.stock); return; }
    const {supabaseUrl,publishableKey}=window.marketConfig;
    const path=photo.path.split('/').map(encodeURIComponent).join('/');
    fetch(supabaseUrl+'/storage/v1/object/authenticated/listing-photos/'+path,{headers:{apikey:publishableKey}})
      .then(response=>response.ok?response.blob():null).then(blob=>{
        if(!blob || node.dataset.photoRequest!==requestId) return;
        const url=URL.createObjectURL(blob);
        node.dataset.objectUrl=url;
        node.style.backgroundImage='url("'+url+'")';
        node.style.backgroundSize='cover';
        node.style.backgroundPosition='center';
      }).catch(()=>{});
  }

  function directoryInfo(group,record) {
    const about = record.about || carrierAbout[record.id] || [
      group==='inspectors' ? `This sample inspection business serves ${record.coverage}.` : record.overview
    ];
    const photos = {carriers:carrierPhotos,brokers:brokerPhotos,inspectors:inspectorPhotos}[group];
    const reviews = {carriers:sampleReviews,brokers:brokerReviews,inspectors:inspectorReviews}[group];
    return {about,photos,reviews};
  }

  const overrides = new Map();
  function apply(changes) {
    overrides.clear();
    for (const row of changes) overrides.set(row.group_name + ':' + row.record_id, row);
    for (const id of Object.keys(auctionPhotos)) {
      const content = overrides.get('listings:'+id)?.provider_details?.content || {};
      let labels = [];
      try { labels = JSON.parse(content.photoLabels || '[]'); } catch { labels = []; }
      const photos = basePhotos[id].map(([style,label],index)=>[style,labels[index] || label]);
      const cover = Number(content.coverPhoto) - 1;
      auctionPhotos[id] = cover > 0 && cover < photos.length ? [photos[cover],...photos.filter((_,index)=>index!==cover)] : photos;
    }
  }
  function all(group) {
    const additions = [...overrides.values()].filter(row => row.group_name === group && row.provider_details?.town && !records[group].some(record=>String(record.id)===row.record_id)).map(row => {
      const {town,state,coverage,services} = row.provider_details;
      return {
        id:row.record_id, name:row.label, town, state, coverage, services, live:row.provider_details.is_live===true,
        mark:row.label.slice(0,2).toUpperCase(), color:'blue', photo:0,
        companyType:{carriers:'Transport provider',brokers:'Customs broker',inspectors:'Container inspector'}[group],
        origins:coverage, destinations:coverage, route:coverage, overview:coverage, about:[coverage],
        example:'Contact the provider for an example job.', notes:'Include the container size, location, and dates in your enquiry.',
        equipment:[], sizes:[], freight:[], shipments:[], commodities:[], attendance:[], fleet:0
      };
    });
    return [...records[group],...additions].map(record => {
      const change = overrides.get(group + ':' + record.id);
      if (!change) return record;
      const content = change.provider_details?.content || {};
      return {
        ...record,
        content,
        ...(group === 'listings' ? {
          ...(content.size ? {size:content.size.replace(/ ?ft$/,'')} : {}),
          ...Object.fromEntries(['condition','city','state'].filter(key=>content[key]).map(key=>[key,content[key]])),
          ...(content.sellerName ? {sellerName:content.sellerName} : {}),
          ...(content.coverImage ? {image:Number(content.coverImage)} : {}),
          ...(content.startsAt ? {startsAt:content.startsAt+':00+08:00'} : {}),
          ...(content.closesAt ? {closesAt:content.closesAt+':00+08:00'} : {})
        } : {}),
        ...(group !== 'listings' ? {
          ...(content.description ? {about:[content.description],overview:content.description} : {}),
          ...(content.coverage ? {coverage:content.coverage} : {}),
          ...(content.example ? {example:content.example} : {}),
          ...(content.notes ? {notes:content.notes} : {}),
          ...Object.fromEntries(['town','state','companyType','origins','destinations','route','fleet'].filter(key=>content[key]).map(key=>[key,key==='fleet'?Number(content[key]):content[key]])),
          ...Object.fromEntries(['services','equipment','shipments','freight','sizes','commodities','attendance'].filter(key=>content[key]).map(key=>[key,content[key].startsWith('[')?JSON.parse(content[key]):content[key].split(',').map(value=>value.trim()).filter(Boolean)]))
        } : {}),
        hidden: change.hidden,
        pendingReview: change.provider_details?.pending_review === true,
        ...(change.label !== null ? group === 'listings' ? {title: change.label} : {name: change.label} : {}),
        ...(change.price !== null ? {price: Number(change.price)} : {}),
        ...(change.featured !== null ? {featured: change.featured} : {})
      };
    });
  }
  window.marketDemo = {basePhotos, specRows, specChips, specsOf, all, apply, auctionInfo, fixedInfo, directoryInfo, directoryGallery, showDirectoryPhoto, auctionPhotos, auctionLotNumber, carrierAbout, carrierPhotos, brokerPhotos, inspectorPhotos, sampleReviews, brokerReviews, inspectorReviews, visible: group => all(group).filter(record => !record.hidden)};
})();
