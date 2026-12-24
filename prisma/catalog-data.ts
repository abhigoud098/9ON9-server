// Fictional demo fixtures. All money is in INR, all times are local IST.
export const services = [
  ['Food', 'utensils', 'Browse fictional restaurants and sample menus.'],
  ['Grocery', 'basket', 'Groceries and pantry staples'],
  ['Ride', 'car', 'Local rides'],
  ['Medicine', 'pill', 'Pharmacy deliveries'],
  ['Shopping', 'bag', 'Shop local stores'],
  ['Parcel', 'package', 'Parcel pickup and delivery'],
  ['Electronics', 'laptop', 'Devices and accessories'],
  ['More', 'grid', 'Additional services'],
] as const;

type Dish = [
  name: string,
  price: number,
  vegetarian: boolean,
  description: string,
];
type DemoRestaurant = {
  name: string;
  cuisines: string[];
  rating: number;
  minutes: number;
  fee: number;
  minimum: number;
  opensAt: string;
  closesAt: string;
  menu: Record<string, Dish[]>;
};
export const restaurants: DemoRestaurant[] = [
  {
    name: 'Copper Kite Kitchen',
    cuisines: ['North Indian', 'Mughlai'],
    rating: 4.6,
    minutes: 32,
    fee: 35,
    minimum: 149,
    opensAt: '11:00',
    closesAt: '23:00',
    menu: {
      Starters: [
        [
          'Paneer Tikka',
          199,
          true,
          'Charred cottage cheese with green chutney',
        ],
        [
          'Chicken Malai Tikka',
          259,
          false,
          'Creamy chicken skewers with cardamom',
        ],
        ['Corn Seekh', 159, true, 'Smoky corn kebabs with coriander'],
      ],
      Curries: [
        ['Dal Makhani', 219, true, 'Slow-cooked black lentils with cream'],
        [
          'Butter Chicken',
          299,
          false,
          'Tandoori chicken in tomato butter gravy',
        ],
        ['Palak Paneer', 239, true, 'Cottage cheese in spiced spinach'],
        [
          'Kadai Chicken',
          279,
          false,
          'Chicken with roasted peppers and crushed coriander',
        ],
      ],
      Breads: [
        ['Garlic Naan', 69, true, 'Tandoor bread with garlic butter'],
        ['Lachha Paratha', 59, true, 'Layered whole wheat flatbread'],
        ['Keema Kulcha', 119, false, 'Flatbread filled with minced lamb'],
      ],
    },
  },
  {
    name: 'Tamarind Orbit',
    cuisines: ['South Indian', 'Andhra'],
    rating: 4.8,
    minutes: 21,
    fee: 24,
    minimum: 99,
    opensAt: '07:00',
    closesAt: '21:30',
    menu: {
      Tiffin: [
        ['Ghee Idli', 89, true, 'Steamed rice cakes with podi and ghee'],
        ['Masala Dosa', 129, true, 'Rice crepe with potato masala'],
        ['Egg Dosa', 149, false, 'Crispy dosa topped with spiced egg'],
      ],
      Meals: [
        ['Curd Rice', 119, true, 'Yoghurt rice with ginger tempering'],
        ['Andhra Chicken Rice', 229, false, 'Pepper chicken and steamed rice'],
        ['Lemon Rice', 109, true, 'Turmeric rice with peanuts and lemon'],
        ['Fish Curry Meal', 269, false, 'Tamarind fish curry with rice'],
      ],
      Snacks: [
        ['Medu Vada', 79, true, 'Two lentil fritters with sambar'],
        ['Chicken 65', 219, false, 'Fried chicken tossed with curry leaves'],
        ['Onion Pakoda', 99, true, 'Crispy onion and gram flour bites'],
      ],
    },
  },
  {
    name: 'Paper Lantern Wok',
    cuisines: ['Chinese', 'Thai'],
    rating: 4.3,
    minutes: 28,
    fee: 29,
    minimum: 159,
    opensAt: '12:00',
    closesAt: '22:30',
    menu: {
      Dumplings: [
        ['Vegetable Momos', 139, true, 'Steamed cabbage and carrot dumplings'],
        ['Chicken Momos', 169, false, 'Chicken dumplings with chilli dip'],
        ['Mushroom Bao', 179, true, 'Fluffy buns with soy mushrooms'],
      ],
      Noodles: [
        ['Hakka Noodles', 169, true, 'Wok noodles with crunchy vegetables'],
        ['Chicken Chow Mein', 219, false, 'Soy noodles with chicken strips'],
        ['Tofu Pad Thai', 249, true, 'Rice noodles with tamarind and peanuts'],
        ['Prawn Pad Thai', 299, false, 'Rice noodles with prawns and lime'],
      ],
      Rice: [
        [
          'Veg Fried Rice',
          159,
          true,
          'Spring onion rice with mixed vegetables',
        ],
        ['Egg Fried Rice', 179, false, 'Wok rice with scrambled egg'],
        ['Thai Basil Rice', 199, true, 'Jasmine rice with basil and tofu'],
      ],
    },
  },
  {
    name: 'Moonlit Crust Lab',
    cuisines: ['Italian', 'Pizza'],
    rating: 4.5,
    minutes: 39,
    fee: 49,
    minimum: 199,
    opensAt: '11:30',
    closesAt: '23:30',
    menu: {
      Sides: [
        ['Garlic Knots', 119, true, 'Herb butter dough knots'],
        ['Chicken Wings', 219, false, 'Roasted wings in chilli glaze'],
        ['Tomato Bruschetta', 149, true, 'Grilled toast with tomato and basil'],
      ],
      Pizza: [
        ['Margherita Pizza', 249, true, 'Tomato, mozzarella and basil'],
        ['BBQ Chicken Pizza', 349, false, 'Smoked chicken and pickled onions'],
        ['Garden Pizza', 299, true, 'Peppers, olives and sweetcorn'],
        ['Pepperoni Pizza', 379, false, 'Pork pepperoni with mozzarella'],
      ],
      Pasta: [
        ['Penne Arrabbiata', 229, true, 'Penne in spicy tomato sauce'],
        ['Chicken Alfredo', 299, false, 'Creamy chicken pasta with garlic'],
        ['Basil Fusilli', 249, true, 'Fusilli with basil and cashew pesto'],
      ],
    },
  },
  {
    name: 'Saffron Signal',
    cuisines: ['Hyderabadi', 'Biryani'],
    rating: 4.1,
    minutes: 36,
    fee: 39,
    minimum: 179,
    opensAt: '12:00',
    closesAt: '23:00',
    menu: {
      Kebabs: [
        ['Hara Bhara Kebab', 169, true, 'Pea and spinach patties'],
        ['Chicken Seekh', 219, false, 'Minced chicken skewers'],
        ['Shami Kebab', 249, false, 'Pan-seared lamb and lentil patties'],
      ],
      Biryani: [
        [
          'Vegetable Biryani',
          189,
          true,
          'Saffron rice layered with vegetables',
        ],
        ['Chicken Dum Biryani', 259, false, 'Slow-steamed chicken and basmati'],
        ['Paneer Biryani', 229, true, 'Basmati with spiced paneer cubes'],
        ['Mutton Biryani', 329, false, 'Tender lamb with mint and fried onion'],
      ],
      Desserts: [
        ['Double Ka Meetha', 99, true, 'Milk-soaked bread pudding'],
        ['Apricot Delight', 119, true, 'Stewed apricots with cream'],
        ['Rice Kheer', 89, true, 'Chilled rice pudding with nuts'],
      ],
    },
  },
];
