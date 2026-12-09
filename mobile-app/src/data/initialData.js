export const DEFAULT_CATEGORIES = [
  {
    "id": "food",
    "name": "Food Delivery",
    "description": "From Restaurants",
    "icon": "🍔",
    "image": "/images/cat-food-cutout.jpg",
    "route": "/food",
    "isActive": true,
    "isVisible": true,
    "badge": "UPTO 60% OFFER"
  },
  {
    "id": "zu-fresh",
    "name": "zu fresh",
    "description": "Instant Grocery & Fresh",
    "icon": "🥬",
    "image": "/images/cat-fresh-cutout.jpg",
    "route": "/zu-fresh",
    "isActive": true,
    "isVisible": true,
    "badge": "FREE DELIVERY"
  },
  {
    "id": "super-zu",
    "name": "Super Zu",
    "description": "AI Smart Chatbot",
    "icon": "🤖",
    "image": "/images/cat-superzu-cutout.jpg",
    "route": "/super-zu",
    "isActive": true,
    "isVisible": true,
    "badge": "ASK CHATBOT"
  },
  {
    "id": "pharmacy",
    "name": "Pharmacy",
    "description": "Medicines & Healthcare",
    "icon": "💊",
    "image": "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=500&h=500&q=80",
    "route": "/pharmacy",
    "isActive": false,
    "isVisible": true,
    "badge": "COMING SOON"
  },
  {
    "id": "grocery",
    "name": "Grocery",
    "description": "Daily essentials, fresh vegetables & fruits",
    "icon": "🛒",
    "image": "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=500&h=500&q=80",
    "route": "/grocery",
    "isActive": false,
    "isVisible": false,
    "badge": "COMING SOON"
  },
  {
    "id": "mobile-carwash-repair",
    "name": "Mobile Carwash & Repair",
    "description": "Doorstep car wash & mobile repair services",
    "icon": "🧼",
    "image": "https://images.unsplash.com/photo-1520340356584-f9917d1eea6f?auto=format&fit=crop&w=500&h=500&q=80",
    "route": "/mobile-carwash-repair",
    "isActive": false,
    "isVisible": false,
    "badge": "COMING SOON"
  },
  {
    "id": "taxi",
    "name": "Taxi",
    "description": "Cars, bike taxi & quick city rides",
    "icon": "🚕",
    "image": "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=500&h=500&q=80",
    "route": "/taxi",
    "isActive": false,
    "isVisible": false,
    "badge": "COMING SOON"
  },
  {
    "id": "job-application",
    "name": "Job Application",
    "description": "Find local jobs & apply quickly",
    "icon": "💼",
    "image": "https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&w=500&h=500&q=80",
    "route": "/jobs",
    "isActive": false,
    "isVisible": false,
    "badge": "COMING SOON"
  },
  {
    "id": "job-hiring",
    "name": "Job Hiring",
    "description": "Post openings & hire verified local staff",
    "icon": "🧑‍💼",
    "image": "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=500&h=500&q=80",
    "route": "/job-hiring",
    "isActive": false,
    "isVisible": false,
    "badge": "COMING SOON"
  },
  {
    "id": "room-booking-rental",
    "name": "Room Booking & Rental",
    "description": "Rooms, apartments & short-stay rentals",
    "icon": "🏨",
    "image": "/images/cat-room.jpg",
    "route": "/rooms",
    "isActive": false,
    "isVisible": false,
    "badge": "COMING SOON"
  },
  {
    "id": "second-sale",
    "name": "Second Sale",
    "description": "Buy & sell quality pre-owned items nearby",
    "icon": "🛍️",
    "image": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=500&h=500&q=80",
    "route": "/second-sale",
    "isActive": false,
    "isVisible": false,
    "badge": "COMING SOON"
  }
];

export const DEFAULT_BANNERS = [
  {
    "id": "banner-home-1",
    "tag": "Company Offer",
    "offerSource": "Company Offer",
    "title": "Welcome to zu online — Superhero Speed Delivery",
    "subtitle": "Use code ZU50 on Food orders & save up to €5.00 today!",
    "placement": "all",
    "imageUrl": ""
  },
  {
    "id": "banner-food-top-1",
    "tag": "Shop Offer",
    "offerSource": "Shop Offer",
    "title": "Valletta Crust — Flat €2.00 Deals & Free Delivery",
    "subtitle": "Fresh wood-fired slices & sides delivered hot in 25 mins.",
    "placement": "food-top",
    "imageUrl": ""
  },
  {
    "id": "banner-food-top-2",
    "tag": "Company Offer",
    "offerSource": "Company Offer",
    "title": "Zero Delivery Fee with Code FREEDEL",
    "subtitle": "Valid across all open restaurants on orders above €10.",
    "placement": "food-top",
    "imageUrl": ""
  },
  {
    "id": "banner-food-mid-1",
    "tag": "Mid-Day Deal",
    "offerSource": "Company Offer",
    "title": "Hungry in a Hurry? Try Our €2 Pocket Bites!",
    "subtitle": "Quick snacks, wraps & drinks starting at just €2.00.",
    "placement": "food-mid",
    "imageUrl": ""
  }
];

export const DEFAULT_COUPONS = [
  {
    "code": "ZU50",
    "label": "50% OFF (up to €5)",
    "type": "percent",
    "value": 50,
    "maxDiscount": 5,
    "minOrder": 6
  },
  {
    "code": "SAVE2",
    "label": "Flat €2.00 OFF",
    "type": "flat",
    "value": 2,
    "maxDiscount": 2,
    "minOrder": 5
  },
  {
    "code": "FREEDEL",
    "label": "Free Delivery",
    "type": "free_delivery",
    "value": 0,
    "maxDiscount": 2.5,
    "minOrder": 8
  }
];

export const DEFAULT_SHOPS = [
  {
    "id": "shop-1",
    "vertical": "food",
    "name": "Spice Hub Kitchen",
    "cuisine": "Indian • Biryani • Curry",
    "rating": 4.8,
    "time": "20-25 min",
    "distanceKm": 1.2,
    "zone": "Sliema",
    "lat": "35.9122",
    "lng": "14.5041",
    "email": "spicehub@zuonline.com",
    "phone": "+356 2133 4401",
    "altPhone": "+356 9933 4402",
    "mainImage": "",
    "fssaiNumber": "FSSAI-MLT-102938",
    "gstNumber": "MT19283746",
    "openTime": "10:00",
    "closeTime": "23:00",
    "commissionPercent": 18,
    "partnerLoginId": "SHOP_SPICE",
    "partnerPassword": "shop123",
    "isOpen": true,
    "freeDelivery": false,
    "isBudgetFriendly": true,
    "isNearest": true,
    "hasTopOffer": true,
    "isBranded": true,
    "isNewShop": false,
    "offerBadge": "30% OFF up to €5",
    "specialMention": "Chef Special: Authentic Hyderabadi Chicken Dum Biryani cooked in clay pots every hour!",
    "emoji": "🍛"
  },
  {
    "id": "shop-2",
    "vertical": "food",
    "name": "Valletta Crust",
    "cuisine": "Pizza • Italian • Pasta",
    "rating": 4.7,
    "time": "25-30 min",
    "distanceKm": 1.8,
    "zone": "Valletta",
    "lat": "35.8989",
    "lng": "14.5146",
    "email": "vallettacrust@zuonline.com",
    "phone": "+356 2122 8890",
    "altPhone": "+356 9922 8891",
    "mainImage": "",
    "fssaiNumber": "FSSAI-MLT-204811",
    "gstNumber": "",
    "openTime": "11:00",
    "closeTime": "23:30",
    "commissionPercent": 15,
    "partnerLoginId": "SHOP_CRUST",
    "partnerPassword": "shop123",
    "isOpen": true,
    "freeDelivery": true,
    "isBudgetFriendly": false,
    "isNearest": true,
    "hasTopOffer": true,
    "isBranded": true,
    "isNewShop": false,
    "offerBadge": "FREE DELIVERY",
    "specialMention": "Special Mention: 48-hour fermented sourdough pizza crust with fresh Maltese mozzarella.",
    "emoji": "🍕"
  },
  {
    "id": "shop-3",
    "vertical": "food",
    "name": "Sky Grill & Co",
    "cuisine": "Burgers • Fries • Shakes",
    "rating": 4.5,
    "time": "15-20 min",
    "distanceKm": 0.9,
    "zone": "Sliema",
    "lat": "35.9140",
    "lng": "14.5020",
    "email": "skygrill@zuonline.com",
    "phone": "+356 2131 7744",
    "altPhone": "+356 9931 7745",
    "mainImage": "",
    "fssaiNumber": "FSSAI-MLT-309122",
    "gstNumber": "MT88112233",
    "openTime": "09:30",
    "closeTime": "22:30",
    "commissionPercent": 16,
    "partnerLoginId": "SHOP_SKY",
    "partnerPassword": "shop123",
    "isOpen": true,
    "freeDelivery": true,
    "isBudgetFriendly": true,
    "isNearest": true,
    "hasTopOffer": false,
    "isBranded": true,
    "isNewShop": true,
    "offerBadge": "€2 Bites Inside",
    "specialMention": "Special Mention: Double-smashed beef & crispy chicken burgers grilled to order.",
    "emoji": "🍔"
  },
  {
    "id": "shop-4",
    "vertical": "food",
    "name": "Malabar Express",
    "cuisine": "South Indian • Dosa • Snacks",
    "rating": 4.6,
    "time": "20-30 min",
    "distanceKm": 2.4,
    "zone": "Msida",
    "lat": "35.8978",
    "lng": "14.4894",
    "email": "malabar@zuonline.com",
    "phone": "+356 2144 5510",
    "altPhone": "+356 9944 5511",
    "mainImage": "",
    "fssaiNumber": "FSSAI-MLT-405677",
    "gstNumber": "",
    "openTime": "08:00",
    "closeTime": "22:00",
    "commissionPercent": 14,
    "partnerLoginId": "SHOP_MALABAR",
    "partnerPassword": "shop123",
    "isOpen": true,
    "freeDelivery": false,
    "isBudgetFriendly": true,
    "isNearest": false,
    "hasTopOffer": true,
    "isBranded": true,
    "isNewShop": false,
    "offerBadge": "20% OFF + €2 Snacks",
    "specialMention": "Special Mention: Crispy Ghee Roast Masala Dosa & fresh filter coffee served hot!",
    "emoji": "🥞"
  },
  {
    "id": "shop-5",
    "vertical": "food",
    "name": "Fresh Breeze Cafe",
    "cuisine": "Healthy • Smoothies • Wraps",
    "rating": 4.4,
    "time": "25-35 min",
    "distanceKm": 3.1,
    "zone": "St. Julian's",
    "lat": "35.9184",
    "lng": "14.4898",
    "email": "freshbreeze@zuonline.com",
    "phone": "+356 2138 6620",
    "altPhone": "",
    "mainImage": "",
    "fssaiNumber": "FSSAI-MLT-501122",
    "gstNumber": "MT44556677",
    "openTime": "08:00",
    "closeTime": "20:00",
    "commissionPercent": 15,
    "partnerLoginId": "SHOP_BREEZE",
    "partnerPassword": "shop123",
    "isOpen": true,
    "freeDelivery": true,
    "isBudgetFriendly": false,
    "isNearest": false,
    "hasTopOffer": false,
    "isBranded": false,
    "isNewShop": true,
    "offerBadge": "Free Delivery",
    "specialMention": "Special Mention: 100% cold-pressed juices and high-protein Mediterranean wraps.",
    "emoji": "🥗"
  },
  {
    "id": "shop-6",
    "vertical": "food",
    "name": "Midnight Kebab House",
    "cuisine": "Wraps • Grill • Shawarma",
    "rating": 4.3,
    "time": "30-40 min",
    "distanceKm": 2.7,
    "zone": "Valletta",
    "lat": "35.8970",
    "lng": "14.5120",
    "email": "midnightkebab@zuonline.com",
    "phone": "+356 2124 9900",
    "altPhone": "+356 9924 9901",
    "mainImage": "",
    "fssaiNumber": "FSSAI-MLT-608899",
    "gstNumber": "",
    "openTime": "18:00",
    "closeTime": "03:00",
    "commissionPercent": 18,
    "partnerLoginId": "SHOP_KEBAB",
    "partnerPassword": "shop123",
    "isOpen": false,
    "freeDelivery": false,
    "isBudgetFriendly": true,
    "isNearest": false,
    "hasTopOffer": false,
    "isBranded": false,
    "isNewShop": false,
    "offerBadge": "Opens at 6 PM",
    "specialMention": "Special Mention: Charcoal-roasted lamb & chicken shawarma with garlic sauce.",
    "emoji": "🌯"
  }
];

export const DEFAULT_FOOD_CATEGORIES = [
  {
    "id": "fcat-breakfast",
    "name": "Breakfast Special",
    "icon": "🥞",
    "image": "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=500&h=500&q=80",
    "subCategories": [
      "Masala Dosa",
      "Appam & Stew",
      "Morning Chai Combo"
    ],
    "isTimeBased": true,
    "startTime": "06:00",
    "endTime": "11:30"
  },
  {
    "id": "fcat-biryani",
    "name": "Biryani",
    "icon": "🍛",
    "image": "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=500&h=500&q=80",
    "subCategories": [
      "Chicken Dum Biryani",
      "Malabar Biryani",
      "Veg Biryani"
    ],
    "isTimeBased": false,
    "startTime": "",
    "endTime": ""
  },
  {
    "id": "fcat-mandhi",
    "name": "Mandhi",
    "icon": "🍗",
    "image": "https://images.unsplash.com/photo-1529006557810-274b9b2fc783?auto=format&fit=crop&w=500&h=500&q=80",
    "subCategories": [
      "Alfaham Mandhi",
      "Kuzhimandi",
      "Peri-Peri Mandhi"
    ],
    "isTimeBased": true,
    "startTime": "11:30",
    "endTime": "23:30"
  },
  {
    "id": "fcat-porotta",
    "name": "Porotta",
    "icon": "🫓",
    "image": "https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=500&h=500&q=80",
    "subCategories": [
      "Malabar Porotta",
      "Kothu Porotta",
      "Porotta & Beef"
    ],
    "isTimeBased": false,
    "startTime": "",
    "endTime": ""
  },
  {
    "id": "fcat-chapati",
    "name": "Chapati",
    "icon": "🥙",
    "image": "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=500&h=500&q=80",
    "subCategories": [
      "Chapati & Curry",
      "Egg Roast & Chapati"
    ],
    "isTimeBased": false,
    "startTime": "",
    "endTime": ""
  },
  {
    "id": "fcat-evening",
    "name": "Evening Special",
    "icon": "☕",
    "image": "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=500&h=500&q=80",
    "subCategories": [
      "Evening Tea & Snacks",
      "Loaded Fries",
      "Samosa Platter"
    ],
    "isTimeBased": true,
    "startTime": "15:30",
    "endTime": "19:00"
  },
  {
    "id": "fcat-night",
    "name": "Night Special",
    "icon": "🌙",
    "image": "https://images.unsplash.com/photo-1529006557810-274b9b2fc783?auto=format&fit=crop&w=500&h=500&q=80",
    "subCategories": [
      "Night Grill Box",
      "Midnight Pizza Box"
    ],
    "isTimeBased": true,
    "startTime": "19:00",
    "endTime": "23:59"
  },
  {
    "id": "fcat-salad",
    "name": "Salad",
    "icon": "🥗",
    "image": "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=500&h=500&q=80",
    "subCategories": [
      "Greek Salad",
      "Protein Bowl",
      "Avocado Mix"
    ],
    "isTimeBased": false,
    "startTime": "",
    "endTime": ""
  },
  {
    "id": "fcat-fastfood",
    "name": "Pizza & Burgers",
    "icon": "🍔",
    "image": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=500&h=500&q=80",
    "subCategories": [
      "Wood-Fired Pizza",
      "Smash Burgers",
      "Crispy Fries"
    ],
    "isTimeBased": false,
    "startTime": "",
    "endTime": ""
  }
];

export const SAMPLE_FOOD_ITEMS = [
  {
    "id": "f1",
    "shopId": "shop-1",
    "foodCategoryId": "fcat-biryani",
    "subCategory": "Chicken Dum Biryani",
    "name": "Chicken Dum Biryani",
    "restaurant": "Spice Hub Kitchen",
    "category": "Biryani",
    "description": "Fragrant basmati rice slow-cooked with saffron, caramelized onions & raita.",
    "dietaryNote": "Halal • Raita & Masala Gravy Included!",
    "price": 11.5,
    "originalPrice": 14,
    "variants": [
      {
        "label": "Quarter",
        "price": 7.5
      },
      {
        "label": "Half",
        "price": 11.5
      },
      {
        "label": "Full",
        "price": 18.5
      }
    ],
    "addonGroups": [
      {
        "id": "grp-cutlery-f1",
        "title": "Add Cutlery",
        "required": true,
        "multiSelect": false,
        "options": [
          {
            "id": "opt-no-cut",
            "label": "No",
            "price": 0
          },
          {
            "id": "opt-yes-cut",
            "label": "Add Cutlery",
            "price": 0.5
          }
        ]
      },
      {
        "id": "grp-sides-f1",
        "title": "Suggested Combos & Extras",
        "required": false,
        "multiSelect": true,
        "options": [
          {
            "id": "opt-fries-drink",
            "label": "SUPER DEAL! Fries + Soft Drink",
            "price": 4
          },
          {
            "id": "opt-egg",
            "label": "Extra Boiled Egg (2 pcs)",
            "price": 1.5
          },
          {
            "id": "opt-salan",
            "label": "Extra Mirchi Ka Salan",
            "price": 1
          }
        ]
      }
    ],
    "isTopOffer": true,
    "isTwoEuro": false,
    "rating": 4.8,
    "time": "20-25 min",
    "emoji": "🍛",
    "image": "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=500&h=500&q=80"
  },
  {
    "id": "f2",
    "shopId": "shop-1",
    "name": "Crispy Samosa (2 pcs)",
    "restaurant": "Spice Hub Kitchen",
    "category": "€2 Foods",
    "price": 2,
    "originalPrice": 3.5,
    "isTopOffer": true,
    "isTwoEuro": true,
    "rating": 4.7,
    "time": "15-20 min",
    "emoji": "🥟",
    "image": "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=500&h=500&q=80"
  },
  {
    "id": "f3",
    "shopId": "shop-2",
    "foodCategoryId": "fcat-fastfood",
    "subCategory": "Wood-Fired Pizza",
    "name": "Margherita Wood-Fired Pizza",
    "restaurant": "Valletta Crust",
    "category": "Pizza",
    "price": 12.5,
    "originalPrice": 15,
    "isTopOffer": true,
    "isTwoEuro": false,
    "rating": 4.8,
    "time": "25-30 min",
    "emoji": "🍕",
    "image": "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=500&h=500&q=80"
  },
  {
    "id": "f4",
    "shopId": "shop-2",
    "name": "Cheesy Garlic Bread",
    "restaurant": "Valletta Crust",
    "category": "€2 Foods",
    "price": 2,
    "originalPrice": 3.5,
    "isTopOffer": true,
    "isTwoEuro": true,
    "rating": 4.6,
    "time": "15-20 min",
    "emoji": "🥖",
    "image": "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=500&h=500&q=80"
  },
  {
    "id": "f5",
    "shopId": "shop-3",
    "foodCategoryId": "fcat-fastfood",
    "subCategory": "Smash Burgers",
    "name": "Classic Smash Burger",
    "restaurant": "Sky Grill & Co",
    "category": "Burgers",
    "description": "Double-smashed beef patty, aged cheddar, house burger sauce & brioche bun.",
    "dietaryNote": "Halal • * SUPER DEAL! * French Fries + Soft Drink ONLY €4",
    "price": 8.5,
    "originalPrice": 10.5,
    "addonGroups": [
      {
        "id": "grp-cutlery-f5",
        "title": "Add Cutlery",
        "required": true,
        "multiSelect": false,
        "options": [
          {
            "id": "opt-no-cut5",
            "label": "No",
            "price": 0
          },
          {
            "id": "opt-yes-cut5",
            "label": "Add Cutlery",
            "price": 0.5
          }
        ]
      },
      {
        "id": "grp-meal-f5",
        "title": "Make it a Meal & Extra Toppings",
        "required": false,
        "multiSelect": true,
        "options": [
          {
            "id": "opt-meal-f5",
            "label": "French Fries + Soft Drink Combo",
            "price": 4
          },
          {
            "id": "opt-cheese-f5",
            "label": "Extra Melted Cheddar",
            "price": 1.2
          },
          {
            "id": "opt-garlic-f5",
            "label": "Extra Garlic Mayo Dip",
            "price": 0.6
          }
        ]
      }
    ],
    "isTopOffer": true,
    "isTwoEuro": false,
    "rating": 4.6,
    "time": "15-20 min",
    "emoji": "🍔",
    "image": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=500&h=500&q=80"
  },
  {
    "id": "f6",
    "shopId": "shop-3",
    "foodCategoryId": "fcat-fastfood",
    "subCategory": "Crispy Fries",
    "name": "Peri-Peri Mini Fries",
    "restaurant": "Sky Grill & Co",
    "category": "€2 Foods",
    "price": 2,
    "originalPrice": 3,
    "isTopOffer": false,
    "isTwoEuro": true,
    "rating": 4.5,
    "time": "15-20 min",
    "emoji": "🍟",
    "image": "https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?auto=format&fit=crop&w=500&h=500&q=80"
  },
  {
    "id": "f7",
    "shopId": "shop-4",
    "foodCategoryId": "fcat-breakfast",
    "subCategory": "Masala Dosa",
    "name": "Masala Dosa & Chutney",
    "restaurant": "Malabar Express",
    "category": "South Indian",
    "price": 7.5,
    "originalPrice": 9,
    "isTopOffer": true,
    "isTwoEuro": false,
    "rating": 4.7,
    "time": "20-25 min",
    "emoji": "🥞",
    "image": "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=500&h=500&q=80"
  },
  {
    "id": "f8",
    "shopId": "shop-4",
    "foodCategoryId": "fcat-breakfast",
    "subCategory": "Morning Chai Combo",
    "name": "Pazham Pori & Chai Combo",
    "restaurant": "Malabar Express",
    "category": "€2 Foods",
    "price": 2,
    "originalPrice": 3.2,
    "isTopOffer": true,
    "isTwoEuro": true,
    "rating": 4.9,
    "time": "15-20 min",
    "emoji": "☕",
    "image": "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=500&h=500&q=80"
  },
  {
    "id": "f9",
    "shopId": "shop-5",
    "name": "Iced Mango Smoothie Bowl",
    "restaurant": "Fresh Breeze Cafe",
    "category": "Healthy",
    "price": 6.5,
    "originalPrice": 8,
    "isTopOffer": false,
    "isTwoEuro": false,
    "rating": 4.7,
    "time": "20-25 min",
    "emoji": "🥤",
    "image": "/images/cat-fresh.jpg"
  },
  {
    "id": "f10",
    "shopId": "shop-6",
    "name": "Chicken Shawarma Wrap",
    "restaurant": "Midnight Kebab House",
    "category": "Wraps",
    "price": 7,
    "originalPrice": 8.5,
    "isTopOffer": false,
    "isTwoEuro": false,
    "rating": 4.4,
    "time": "30-35 min",
    "emoji": "🌯",
    "image": "https://images.unsplash.com/photo-1529006557810-274b9b2fc783?auto=format&fit=crop&w=500&h=500&q=80"
  },
  {
    "id": "f11",
    "shopId": "shop-1",
    "foodCategoryId": "fcat-biryani",
    "subCategory": "Chicken Dum Biryani",
    "name": "Butter Chicken & Naan",
    "restaurant": "Spice Hub Kitchen",
    "category": "Curry",
    "price": 11.5,
    "originalPrice": 13.5,
    "isTopOffer": true,
    "isTwoEuro": false,
    "rating": 4.8,
    "time": "20-25 min",
    "emoji": "🍛",
    "image": "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=500&h=500&q=80"
  },
  {
    "id": "f12",
    "shopId": "shop-4",
    "foodCategoryId": "fcat-biryani",
    "subCategory": "Malabar Biryani",
    "name": "Malabar Chicken Biryani",
    "restaurant": "Malabar Express",
    "category": "Biryani",
    "price": 10.5,
    "originalPrice": 12.5,
    "isTopOffer": true,
    "isTwoEuro": false,
    "rating": 4.8,
    "time": "20-25 min",
    "emoji": "🍛",
    "image": "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=500&h=500&q=80"
  },
  {
    "id": "f13",
    "shopId": "shop-1",
    "foodCategoryId": "fcat-mandhi",
    "subCategory": "Alfaham Mandhi",
    "name": "Charcoal Alfaham Mandhi",
    "restaurant": "Spice Hub Kitchen",
    "category": "Mandhi",
    "price": 13,
    "originalPrice": 15.5,
    "variants": [
      {
        "label": "Quarter",
        "price": 8.5
      },
      {
        "label": "Half",
        "price": 13
      },
      {
        "label": "Full",
        "price": 23
      }
    ],
    "isTopOffer": true,
    "isTwoEuro": false,
    "rating": 4.9,
    "time": "25-30 min",
    "emoji": "🍗",
    "image": "https://images.unsplash.com/photo-1529006557810-274b9b2fc783?auto=format&fit=crop&w=500&h=500&q=80"
  },
  {
    "id": "f14",
    "shopId": "shop-4",
    "foodCategoryId": "fcat-mandhi",
    "subCategory": "Kuzhimandi",
    "name": "Arabic Chicken Kuzhimandi",
    "restaurant": "Malabar Express",
    "category": "Mandhi",
    "price": 12,
    "originalPrice": 14,
    "variants": [
      {
        "label": "Quarter",
        "price": 7.5
      },
      {
        "label": "Half",
        "price": 12
      },
      {
        "label": "Full",
        "price": 21.5
      }
    ],
    "isTopOffer": false,
    "isTwoEuro": false,
    "rating": 4.7,
    "time": "25-30 min",
    "emoji": "🍗",
    "image": "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=500&h=500&q=80"
  },
  {
    "id": "f15",
    "shopId": "shop-5",
    "foodCategoryId": "fcat-salad",
    "subCategory": "Greek Salad",
    "name": "Mediterranean Greek Feta Salad",
    "restaurant": "Fresh Breeze Cafe",
    "category": "Salad",
    "price": 8,
    "originalPrice": 9.5,
    "isTopOffer": false,
    "isTwoEuro": false,
    "rating": 4.8,
    "time": "15-20 min",
    "emoji": "🥗",
    "image": "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=500&h=500&q=80"
  },
  {
    "id": "f16",
    "shopId": "shop-3",
    "foodCategoryId": "fcat-salad",
    "subCategory": "Protein Bowl",
    "name": "Grilled Chicken Caesar Salad",
    "restaurant": "Sky Grill & Co",
    "category": "Salad",
    "price": 9,
    "originalPrice": 10.5,
    "isTopOffer": true,
    "isTwoEuro": false,
    "rating": 4.6,
    "time": "15-20 min",
    "emoji": "🥗",
    "image": "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=500&h=500&q=80"
  },
  {
    "id": "f17",
    "shopId": "shop-4",
    "foodCategoryId": "fcat-porotta",
    "subCategory": "Malabar Porotta",
    "name": "Flaky Malabar Porotta & Beef Roast",
    "restaurant": "Malabar Express",
    "category": "Porotta",
    "price": 9.5,
    "originalPrice": 11.5,
    "isTopOffer": true,
    "isTwoEuro": false,
    "rating": 4.9,
    "time": "20-25 min",
    "emoji": "🫓",
    "image": "https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=500&h=500&q=80"
  },
  {
    "id": "f18",
    "shopId": "shop-1",
    "foodCategoryId": "fcat-porotta",
    "subCategory": "Kothu Porotta",
    "name": "Spicy Chicken Kothu Porotta",
    "restaurant": "Spice Hub Kitchen",
    "category": "Porotta",
    "price": 10,
    "originalPrice": 12,
    "isTopOffer": true,
    "isTwoEuro": false,
    "rating": 4.8,
    "time": "20-25 min",
    "emoji": "🫓",
    "image": "https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=500&h=500&q=80"
  },
  {
    "id": "f19",
    "shopId": "shop-1",
    "foodCategoryId": "fcat-chapati",
    "subCategory": "Chapati & Curry",
    "name": "Soft Wheat Chapati (3 pcs) & Chicken Curry",
    "restaurant": "Spice Hub Kitchen",
    "category": "Chapati",
    "price": 8.5,
    "originalPrice": 10,
    "isTopOffer": false,
    "isTwoEuro": false,
    "rating": 4.7,
    "time": "20-25 min",
    "emoji": "🥙",
    "image": "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=500&h=500&q=80"
  },
  {
    "id": "f20",
    "shopId": "shop-4",
    "foodCategoryId": "fcat-chapati",
    "subCategory": "Egg Roast & Chapati",
    "name": "Nadan Egg Roast & Chapati Combo",
    "restaurant": "Malabar Express",
    "category": "Chapati",
    "price": 7.5,
    "originalPrice": 9,
    "isTopOffer": true,
    "isTwoEuro": false,
    "rating": 4.7,
    "time": "20-25 min",
    "emoji": "🥙",
    "image": "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=500&h=500&q=80"
  },
  {
    "id": "f21",
    "shopId": "shop-4",
    "foodCategoryId": "fcat-evening",
    "subCategory": "Evening Tea & Snacks",
    "name": "Crispy Onion Vada & Masala Chai",
    "restaurant": "Malabar Express",
    "category": "Evening Special",
    "price": 4.5,
    "originalPrice": 6,
    "isTopOffer": true,
    "isTwoEuro": false,
    "rating": 4.8,
    "time": "15-20 min",
    "emoji": "☕",
    "image": "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=500&h=500&q=80"
  },
  {
    "id": "f22",
    "shopId": "shop-3",
    "foodCategoryId": "fcat-evening",
    "subCategory": "Loaded Fries",
    "name": "Cheesy Loaded Chicken Fries",
    "restaurant": "Sky Grill & Co",
    "category": "Evening Special",
    "price": 6,
    "originalPrice": 7.5,
    "isTopOffer": true,
    "isTwoEuro": false,
    "rating": 4.6,
    "time": "15-20 min",
    "emoji": "🍟",
    "image": "https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?auto=format&fit=crop&w=500&h=500&q=80"
  },
  {
    "id": "f23",
    "shopId": "shop-1",
    "foodCategoryId": "fcat-night",
    "subCategory": "Night Grill Box",
    "name": "Charcoal Chicken & Porotta Night Box",
    "restaurant": "Spice Hub Kitchen",
    "category": "Night Special",
    "price": 11,
    "originalPrice": 13,
    "isTopOffer": true,
    "isTwoEuro": false,
    "rating": 4.9,
    "time": "20-25 min",
    "emoji": "🌙",
    "image": "https://images.unsplash.com/photo-1529006557810-274b9b2fc783?auto=format&fit=crop&w=500&h=500&q=80"
  },
  {
    "id": "f24",
    "shopId": "shop-2",
    "foodCategoryId": "fcat-night",
    "subCategory": "Midnight Pizza Box",
    "name": "Pepperoni & Wings Night Combo",
    "restaurant": "Valletta Crust",
    "category": "Night Special",
    "price": 14.5,
    "originalPrice": 17,
    "isTopOffer": true,
    "isTwoEuro": false,
    "rating": 4.8,
    "time": "25-30 min",
    "emoji": "🍕",
    "image": "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=500&h=500&q=80"
  }
];

export const DEFAULT_ZONES = [
  {
    "id": "z1",
    "name": "Sliema",
    "deliveryCharge": 2,
    "radiusKm": 5,
    "lat": 35.9122,
    "lng": 14.5041,
    "minOrder": 5,
    "isActive": true
  },
  {
    "id": "z2",
    "name": "Valletta",
    "deliveryCharge": 2.5,
    "radiusKm": 4,
    "lat": 35.8989,
    "lng": 14.5146,
    "minOrder": 5,
    "isActive": true
  },
  {
    "id": "z3",
    "name": "Msida",
    "deliveryCharge": 2.5,
    "radiusKm": 6,
    "lat": 35.8978,
    "lng": 14.4894,
    "minOrder": 6,
    "isActive": true
  },
  {
    "id": "z4",
    "name": "St. Julian's",
    "deliveryCharge": 3,
    "radiusKm": 5,
    "lat": 35.9181,
    "lng": 14.4901,
    "minOrder": 8,
    "isActive": true
  }
];

export const SAMPLE_INITIAL_ORDERS = [
  {
    "id": "ORD-10012",
    "vertical": "food",
    "customerName": "Fahad Basheer",
    "customerPhone": "+356 9956 2130",
    "customerEmail": "fahad@example.com",
    "customer": "+356 9956 2130",
    "location": "Tower Road, Sliema, Malta",
    "shopId": "shop-1",
    "shopName": "Spice Hub Kitchen",
    "items": [
      {
        "id": "f1",
        "name": "Chicken Dum Biryani",
        "qty": 1,
        "price": 11.5
      },
      {
        "id": "f2",
        "name": "Crispy Samosa (2 pcs)",
        "qty": 1,
        "price": 2
      }
    ],
    "subtotal": 13.5,
    "discount": 0,
    "gst": 0.68,
    "deliveryFee": 2,
    "platformFee": 0.5,
    "total": 16.68,
    "savedAmount": 4,
    "paymentMethod": "Digital Payment (Card/UPI)",
    "paymentStatus": "Paid",
    "status": "Pending",
    "deliveryBoyId": "",
    "chatThreads": {
      "customer": [],
      "shop": [],
      "boy": []
    },
    "adminMessages": [],
    "createdAt": "2026-12-08T17:25:02.170Z"
  },
  {
    "id": "ORD-10011",
    "vertical": "food",
    "customerName": "Unnikuttan KP",
    "customerPhone": "+356 9912 9083",
    "customerEmail": "unnikuttan@example.com",
    "customer": "+356 9912 9083",
    "location": "Republic Street, Valletta, Malta",
    "shopId": "shop-2",
    "shopName": "Valletta Crust",
    "items": [
      {
        "id": "f3",
        "name": "Margherita Wood-Fired Pizza",
        "qty": 1,
        "price": 12.5
      },
      {
        "id": "f4",
        "name": "Cheesy Garlic Bread",
        "qty": 2,
        "price": 2
      }
    ],
    "subtotal": 16.5,
    "discount": 0,
    "gst": 0.83,
    "deliveryFee": 0,
    "platformFee": 0.5,
    "total": 17.83,
    "savedAmount": 5.5,
    "paymentMethod": "Cash On Delivery (COD)",
    "paymentStatus": "Unpaid",
    "status": "Boy Accept",
    "deliveryBoyId": "DB-02",
    "chatThreads": {
      "customer": [],
      "shop": [],
      "boy": []
    },
    "adminMessages": [],
    "createdAt": "2026-12-08T16:52:02.170Z"
  },
  {
    "id": "ORD-10010",
    "vertical": "food",
    "customerName": "Sreehari K Albin",
    "customerPhone": "+356 9974 6318",
    "customerEmail": "sreehari@example.com",
    "customer": "+356 9974 6318",
    "location": "University Rd, Msida, Malta",
    "shopId": "shop-4",
    "shopName": "Malabar Express",
    "items": [
      {
        "id": "f7",
        "name": "Masala Dosa & Chutney",
        "qty": 2,
        "price": 7.5
      }
    ],
    "subtotal": 15,
    "discount": 2,
    "gst": 0.65,
    "deliveryFee": 2.5,
    "platformFee": 0.5,
    "total": 16.65,
    "savedAmount": 5,
    "paymentMethod": "Cash On Delivery (COD)",
    "paymentStatus": "Received",
    "codReceivedDate": "2026-12-08",
    "codReceivedBy": "Sujith (Super Admin)",
    "status": "Delivered",
    "deliveryBoyId": "DB-03",
    "chatThreads": {
      "customer": [],
      "shop": [],
      "boy": []
    },
    "adminMessages": [],
    "createdAt": "2026-12-08T13:37:02.170Z"
  }
];