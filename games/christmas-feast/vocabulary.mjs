export const FOOD_SPRITE_CATEGORIES = [
  {
    name: "Christmas Dinner",
    thName: "อาหารมื้อคริสต์มาส",
    zhName: "圣诞晚餐",
    items: [
      { id: "roast-turkey", label: "Roast turkey", th: "ไก่งวงอบ", zh: "烤火鸡" },
      { id: "stuffed-turkey", label: "Stuffed roast turkey", th: "ไก่งวงอบยัดไส้", zh: "填馅烤火鸡" },
      { id: "brussels-sprouts", label: "Brussels sprouts", th: "กะหล่ำดาว", zh: "抱子甘蓝" },
      { id: "mashed-potatoes", label: "Mashed potatoes", th: "มันฝรั่งบด", zh: "土豆泥" },
      { id: "sadza-meat-vegetables", label: "Sadza with meat and vegetables", th: "ซัดซากับเนื้อและผัก", zh: "萨扎配肉和蔬菜" },
      { id: "braai-grill", label: "Southern African braai", th: "บราย (บาร์บีคิวแอฟริกาใต้)", zh: "南部非洲烧烤" },
    ],
  },
  {
    name: "Christmas Desserts & Drinks",
    thName: "ขนมหวานและเครื่องดื่มคริสต์มาส",
    zhName: "圣诞甜点和饮品",
    items: [
      { id: "gingerbread-cookies", label: "Gingerbread cookies", th: "คุกกี้ขิง", zh: "姜饼" },
      { id: "christmas-pudding", label: "Christmas pudding", th: "พุดดิ้งคริสต์มาส", zh: "圣诞布丁" },
      { id: "yule-log", label: "Chocolate Yule log", th: "เค้กขอนไม้ช็อกโกแลต", zh: "巧克力树干蛋糕" },
      { id: "iced-christmas-cookies", label: "Iced Christmas cookies", th: "คุกกี้คริสต์มาสแต่งหน้าไอซิ่ง", zh: "糖霜圣诞饼干" },
      { id: "eggnog", label: "Eggnog", th: "เอ้กน็อก (เครื่องดื่มนมไข่)", zh: "蛋奶酒" },
      { id: "hot-chocolate", label: "Hot chocolate", th: "ช็อกโกแลตร้อน", zh: "热巧克力" },
    ],
  },
  {
    name: "Festive Breads",
    thName: "ขนมปังเทศกาล",
    zhName: "节日面包",
    items: [
      { id: "panettone", label: "Panettone", th: "ปาเน็ตโตเน (ขนมปังหวานอิตาลี)", zh: "意大利圣诞面包" },
      { id: "stollen", label: "Stollen", th: "สโตเลน (ขนมปังหวานคริสต์มาส)", zh: "史多伦圣诞面包" },
      { id: "fruitcake", label: "Fruitcake", th: "ฟรุตเค้ก", zh: "水果蛋糕" },
      { id: "mince-pies", label: "Mince pies", th: "พายมินซ์ไส้ผลไม้", zh: "圣诞水果馅饼" },
      { id: "tamales", label: "Tamales", th: "ทามาเลส (อาหารห่อใบข้าวโพด)", zh: "墨西哥玉米粽" },
      { id: "roast-pork", label: "Roast pork", th: "หมูอบ", zh: "烤猪肉" },
    ],
  },
  {
    name: "Christmas Dishes Around the World",
    thName: "อาหารคริสต์มาสทั่วโลก",
    zhName: "世界各地的圣诞美食",
    items: [
      { id: "jollof-rice", label: "Jollof rice", th: "ข้าวโจลอฟ", zh: "乔洛夫饭" },
      { id: "pavlova", label: "Fruit-topped pavlova", th: "พาฟโลวาหน้าผลไม้", zh: "水果帕芙洛娃蛋糕" },
      { id: "roast-potatoes", label: "Roast potatoes", th: "มันฝรั่งอบ", zh: "烤土豆" },
      { id: "cranberry-sauce", label: "Cranberry sauce", th: "ซอสแครนเบอร์รี", zh: "蔓越莓酱" },
      { id: "christmas-ham", label: "Christmas ham", th: "แฮมคริสต์มาส", zh: "圣诞火腿" },
      { id: "vegetable-stew", label: "Vegetable stew with bread", th: "สตูว์ผักกับขนมปัง", zh: "蔬菜炖菜配面包" },
    ],
  },
  {
    name: "Christmas Sweets & Drinks",
    thName: "ขนมและเครื่องดื่มคริสต์มาส",
    zhName: "圣诞糖果和饮品",
    items: [
      { id: "candy-canes", label: "Candy canes", th: "ลูกกวาดรูปไม้เท้า", zh: "拐杖糖" },
      { id: "spiced-apple-juice", label: "Spiced apple juice", th: "น้ำแอปเปิลปรุงเครื่องเทศ", zh: "香料苹果汁" },
      { id: "ginger-tea", label: "Ginger tea", th: "ชาขิง", zh: "姜茶" },
      { id: "sorrel-drink", label: "Sorrel drink", th: "เครื่องดื่มกระเจี๊ยบ", zh: "洛神花饮料" },
      { id: "maheu", label: "Maheu", th: "มาเฮว (เครื่องดื่มหมักจากธัญพืช)", zh: "马赫乌谷物饮料" },
      { id: "cinnamon-milk", label: "Cinnamon milk", th: "นมอบเชย", zh: "肉桂牛奶" },
    ],
  },
];

export const FOOD_ITEMS = FOOD_SPRITE_CATEGORIES.flatMap(({ name, thName, zhName, items }) => (
  items.map((item) => ({
    ...item,
    category: name,
    thCategory: thName,
    zhCategory: zhName,
    src: `/assets/games/christmas-feast/${item.id}.webp`,
  }))
));

export const FOOD_SPRITE_BY_ID = Object.fromEntries(
  FOOD_ITEMS.map((item) => [item.id, item]),
);

function shuffle(items, random) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

export function createVocabularyQuestions(random = Math.random) {
  return shuffle(FOOD_ITEMS, random).slice(0, 15).map((item) => {
    const distractors = shuffle(
      FOOD_ITEMS.filter(({ id }) => id !== item.id),
      random,
    ).slice(0, 3);
    const options = [item, ...distractors];

    return {
      category: item.category,
      spriteId: item.id,
      question: "Which food or drink is shown?",
      th: "ในภาพคืออาหารหรือเครื่องดื่มอะไร?",
      zh: "图片中是什么食物或饮料？",
      options: options.map(({ label }) => label),
      thOptions: options.map(({ th }) => th),
      zhOptions: options.map(({ zh }) => zh),
      answer: 0,
      explanation: `The picture shows ${item.label}.`,
      thExplanation: `ในภาพคือ${item.th}`,
      zhExplanation: `图片中是${item.zh}。`,
    };
  });
}
