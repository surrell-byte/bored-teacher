"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { createAnswerOrders } from "./answer-orders.mjs";
import {
  createVocabularyQuestions,
  FOOD_ITEMS,
  FOOD_SPRITE_BY_ID,
  FOOD_SPRITE_CATEGORIES,
} from "./vocabulary.mjs";
import "./christmas-feast.css";

const QUESTION_SPRITE_IDS = [
  "roast-turkey",
  "stuffed-turkey",
  "brussels-sprouts",
  "roast-turkey",
  "mashed-potatoes",
  "gingerbread-cookies",
  "christmas-pudding",
  "yule-log",
  "iced-christmas-cookies",
  "eggnog",
  "hot-chocolate",
  "sadza-meat-vegetables",
  "braai-grill",
  null,
  "vegetable-stew",
];

const questions = [
  { category: "Christmas Dinner", question: "Which meat is traditionally served at many Christmas dinners?", th: "เนื้อสัตว์ชนิดใดที่มักเสิร์ฟในมื้ออาหารวันคริสต์มาส?", zh: "许多家庭的圣诞晚餐通常会吃哪种肉？", options: ["Turkey", "Sushi", "Fish fingers", "Noodles"], thOptions: ["ไก่งวง", "ซูชิ", "ปลาแท่งชุบแป้งทอด", "บะหมี่"], zhOptions: ["火鸡", "寿司", "炸鱼条", "面条"], answer: 0, explanation: "Turkey is a popular traditional Christmas dinner choice in many countries.", thExplanation: "ไก่งวงเป็นอาหารยอดนิยมสำหรับมื้อค่ำวันคริสต์มาสในหลายประเทศ", zhExplanation: "在许多国家，火鸡是圣诞晚餐中很受欢迎的传统食物。" },
  { category: "Christmas Dinner", question: "What is stuffing commonly served with?", th: "อาหารประเภท Stuffing มักเสิร์ฟพร้อมกับอะไร?", zh: "填料通常与什么食物一起搭配？", options: ["Roast turkey", "Ice cream", "Pancakes", "Fruit salad"], thOptions: ["ไก่งวงอบ", "ไอศกรีม", "แพนเค้ก", "สลัดผลไม้"], zhOptions: ["烤火鸡", "冰淇淋", "煎饼", "水果沙拉"], answer: 0, explanation: "Stuffing is often cooked inside or served alongside roast turkey.", thExplanation: "Stuffing มักปรุงสุกในตัวไก่งวงหรือเสิร์ฟคู่กับไก่งวงอบ", zhExplanation: "填料通常放在火鸡里面烹饪，或与烤火鸡一起食用。" },
  { category: "Christmas Dinner", question: "Which vegetable is commonly served at Christmas?", th: "ผักชนิดใดที่มักเสิร์ฟในวันคริสต์มาส?", zh: "圣诞节期间常见的蔬菜是什么？", options: ["Brussels sprouts", "Watermelon", "Banana", "Mango"], thOptions: ["กะหล่ำดาว", "แตงโม", "กล้วย", "มะม่วง"], zhOptions: ["抱子甘蓝", "西瓜", "香蕉", "芒果"], answer: 0, explanation: "Brussels sprouts are a traditional Christmas vegetable in parts of Europe.", thExplanation: "กะหล่ำดาวเป็นผักที่นิยมรับประทานในวันคริสต์มาสในบางประเทศของยุโรป", zhExplanation: "抱子甘蓝是欧洲部分地区圣诞节的传统蔬菜。" },
  { category: "Christmas Dinner", question: "What does 'roast' mean when describing food?", th: "คำว่า Roast หมายถึงอะไรเมื่อใช้พูดถึงอาหาร?", zh: "描述食物时，Roast（烤）是什么意思？", options: ["Cooked using dry heat", "Frozen", "Boiled in water", "Served raw"], thOptions: ["ปรุงด้วยความร้อนแห้ง", "แช่แข็ง", "ต้มในน้ำ", "เสิร์ฟแบบดิบ"], zhOptions: ["用干热烹饪", "冷冻", "用水煮", "生吃"], answer: 0, explanation: "Roasting means cooking food using dry heat, usually in an oven.", thExplanation: "การอบคือการปรุงอาหารด้วยความร้อนแห้ง โดยปกติจะใช้เตาอบ", zhExplanation: "烤是指用干热烹饪食物，通常使用烤箱。" },
  { category: "Christmas Dinner", question: "Which dish is often made with potatoes?", th: "อาหารจานใดมักทำจากมันฝรั่ง?", zh: "哪一道菜通常由土豆制成？", options: ["Mashed potatoes", "Gingerbread", "Eggnog", "Fruit cake"], thOptions: ["มันฝรั่งบด", "ขนมปังขิง", "เอ้กน็อก", "เค้กผลไม้"], zhOptions: ["土豆泥", "姜饼", "蛋奶酒", "水果蛋糕"], answer: 0, explanation: "Mashed potatoes are made by boiling and mashing potatoes.", thExplanation: "มันฝรั่งบดทำโดยการต้มและบดมันฝรั่ง", zhExplanation: "土豆泥是将土豆煮熟后压碎制成的。" },
  { category: "Christmas Desserts", question: "What is gingerbread flavoured with?", th: "ขนมปังขิงมีรสชาติจากอะไร?", zh: "姜饼主要有什么味道？", options: ["Ginger and spices", "Cheese", "Lemon juice", "Pepper only"], thOptions: ["ขิงและเครื่องเทศ", "ชีส", "น้ำมะนาว", "พริกไทยเท่านั้น"], zhOptions: ["姜和香料", "奶酪", "柠檬汁", "只有胡椒"], answer: 0, explanation: "Gingerbread gets its distinctive flavour from ginger and other spices.", thExplanation: "ขนมปังขิงมีรสชาติพิเศษจากขิงและเครื่องเทศชนิดอื่น ๆ", zhExplanation: "姜饼独特的味道来自生姜和其他香料。" },
  { category: "Christmas Desserts", question: "Which dessert is traditionally associated with Britain at Christmas?", th: "ขนมหวานชนิดใดมีความเกี่ยวข้องกับวันคริสต์มาสในอังกฤษ?", zh: "哪种甜点是英国圣诞节的传统食品？", options: ["Christmas pudding", "Mochi", "Churros", "Baklava"], thOptions: ["คริสต์มาสพุดดิ้ง", "โมจิ", "ชูโรส", "บาคลาวา"], zhOptions: ["圣诞布丁", "麻糬", "吉事果", "果仁蜜饼"], answer: 0, explanation: "Christmas pudding is a rich dessert traditionally served in Britain.", thExplanation: "คริสต์มาสพุดดิ้งเป็นขนมหวานที่มีรสเข้มข้นและเป็นประเพณีของอังกฤษ", zhExplanation: "圣诞布丁是一种浓郁的甜点，是英国的传统圣诞食品。" },
  { category: "Christmas Desserts", question: "What is a Yule log cake usually shaped like?", th: "เค้ก Yule log มักมีรูปร่างเหมือนอะไร?", zh: "树干蛋糕通常做成什么形状？", options: ["A log of wood", "A star", "A snowman", "A Christmas tree"], thOptions: ["ท่อนไม้", "ดาว", "ตุ๊กตาหิมะ", "ต้นคริสต์มาส"], zhOptions: ["木头", "星星", "雪人", "圣诞树"], answer: 0, explanation: "A Yule log cake is decorated to look like a wooden log.", thExplanation: "เค้ก Yule log ตกแต่งให้ดูเหมือนท่อนไม้", zhExplanation: "树干蛋糕经过装饰，看起来像一段木头。" },
  { category: "Christmas Desserts", question: "What is often used to decorate Christmas cookies?", th: "อะไรที่มักใช้ตกแต่งคุกกี้คริสต์มาส?", zh: "圣诞饼干通常用什么来装饰？", options: ["Icing and sprinkles", "Mustard", "Soy sauce", "Olive oil"], thOptions: ["น้ำตาลไอซิ่งและเกล็ดน้ำตาล", "มัสตาร์ด", "ซีอิ๊ว", "น้ำมันมะกอก"], zhOptions: ["糖霜和彩糖", "芥末", "酱油", "橄榄油"], answer: 0, explanation: "Icing and colourful sprinkles are popular cookie decorations.", thExplanation: "น้ำตาลไอซิ่งและเกล็ดน้ำตาลหลากสีเป็นของตกแต่งคุกกี้ที่นิยมใช้", zhExplanation: "糖霜和彩色糖粒是常见的饼干装饰。" },
  { category: "Christmas Drinks", question: "What is eggnog traditionally made with?", th: "เอ้กน็อกทำจากส่วนผสมอะไรเป็นหลัก?", zh: "传统蛋奶酒主要由什么制成？", options: ["Milk, eggs and sugar", "Tomatoes and water", "Coffee and rice", "Orange juice"], thOptions: ["นม ไข่ และน้ำตาล", "มะเขือเทศและน้ำ", "กาแฟและข้าว", "น้ำส้ม"], zhOptions: ["牛奶、鸡蛋和糖", "西红柿和水", "咖啡和米饭", "橙汁"], answer: 0, explanation: "Eggnog is a creamy drink made with milk, eggs and sugar.", thExplanation: "เอ้กน็อกเป็นเครื่องดื่มเนื้อครีมที่ทำจากนม ไข่ และน้ำตาล", zhExplanation: "蛋奶酒是一种由牛奶、鸡蛋和糖制成的奶油饮品。" },
  { category: "Christmas Drinks", question: "Which drink is often served warm during winter?", th: "เครื่องดื่มชนิดใดมักเสิร์ฟแบบอุ่นในฤดูหนาว?", zh: "哪种饮料经常在冬天趁热饮用？", options: ["Hot chocolate", "Iced tea", "Cold lemonade", "Milkshake"], thOptions: ["ช็อกโกแลตร้อน", "ชาเย็น", "น้ำมะนาวเย็น", "มิลค์เชค"], zhOptions: ["热巧克力", "冰茶", "冰柠檬水", "奶昔"], answer: 0, explanation: "Hot chocolate is a popular warm winter drink.", thExplanation: "ช็อกโกแลตร้อนเป็นเครื่องดื่มอุ่น ๆ ที่ได้รับความนิยมในฤดูหนาว", zhExplanation: "热巧克力是一种很受欢迎的冬季热饮。" },
  { category: "Christmas Around the World", question: "What is a popular Christmas meal in Zimbabwe?", th: "อาหารมื้อคริสต์มาสที่ได้รับความนิยมในซิมบับเวคืออะไร?", zh: "津巴布韦常见的圣诞节食物是什么？", options: ["Sadza and meat", "Sushi and noodles", "Tacos and salsa", "Fish and chips only"], thOptions: ["ซัดซาและเนื้อสัตว์", "ซูชิและบะหมี่", "ทาโก้และซัลซา", "ปลาและมันฝรั่งทอดเท่านั้น"], zhOptions: ["萨扎和肉类", "寿司和面条", "塔可和莎莎酱", "只有炸鱼薯条"], answer: 0, explanation: "Many Zimbabwean families enjoy sadza with meat and vegetables at Christmas.", thExplanation: "หลายครอบครัวในซิมบับเวรับประทานซัดซาพร้อมเนื้อสัตว์และผักในวันคริสต์มาส", zhExplanation: "许多津巴布韦家庭在圣诞节会享用萨扎、肉类和蔬菜。" },
  { category: "Christmas Around the World", question: "What does 'braai' mean in Southern Africa?", th: "คำว่า Braai ในแอฟริกาตอนใต้หมายถึงอะไร?", zh: "在非洲南部，Braai 是什么意思？", options: ["Barbecue", "A dessert", "A hot drink", "A type of cake"], thOptions: ["การทำบาร์บีคิว", "ขนมหวาน", "เครื่องดื่มร้อน", "เค้กชนิดหนึ่ง"], zhOptions: ["烧烤", "甜点", "热饮", "一种蛋糕"], answer: 0, explanation: "A braai is a Southern African barbecue, often enjoyed with family and friends.", thExplanation: "Braai คือการทำบาร์บีคิวแบบแอฟริกาตอนใต้ ซึ่งมักรับประทานกับครอบครัวและเพื่อน ๆ", zhExplanation: "Braai 是非洲南部的一种烧烤活动，常与家人和朋友一起享用。" },
  { category: "Christmas Around the World", question: "Which fruit is often associated with Christmas in some countries?", th: "ผลไม้ชนิดใดที่เกี่ยวข้องกับวันคริสต์มาสในบางประเทศ?", zh: "在一些国家，哪种水果常与圣诞节联系在一起？", options: ["Oranges", "Avocados only", "Watermelons", "Coconuts only"], thOptions: ["ส้ม", "อะโวคาโดเท่านั้น", "แตงโม", "มะพร้าวเท่านั้น"], zhOptions: ["橙子", "只有鳄梨", "西瓜", "只有椰子"], answer: 0, explanation: "Oranges have been a traditional Christmas treat in some cultures.", thExplanation: "ส้มเป็นของกินเล่นในวันคริสต์มาสตามประเพณีของบางวัฒนธรรม", zhExplanation: "在一些文化中，橙子一直是传统的圣诞节食品。" },
  { category: "Christmas Around the World", question: "What is the main purpose of a Christmas feast?", th: "จุดประสงค์หลักของการจัดงานเลี้ยงอาหารคริสต์มาสคืออะไร?", zh: "圣诞盛宴的主要目的是什么？", options: ["To celebrate and share food together", "To compete in cooking", "To eat alone", "To avoid celebrations"], thOptions: ["เพื่อเฉลิมฉลองและแบ่งปันอาหารร่วมกัน", "เพื่อแข่งขันทำอาหาร", "เพื่อรับประทานคนเดียว", "เพื่อหลีกเลี่ยงการเฉลิมฉลอง"], zhOptions: ["一起庆祝并分享食物", "参加烹饪比赛", "独自吃饭", "避免庆祝活动"], answer: 0, explanation: "Christmas meals are often about sharing food and spending time together.", thExplanation: "มื้ออาหารคริสต์มาสมักเกี่ยวกับการแบ่งปันอาหารและใช้เวลาร่วมกัน", zhExplanation: "圣诞聚餐通常是为了分享食物、共度美好时光。" }
];

const translations = {
  en: { title: "Christmas Feast Challenge", subtitle: "How much do you know about Christmas food?", learnVocab: "LEARN FOOD & DRINK VOCABULARY", vocabQuiz: "VOCABULARY QUIZ", generalQuiz: "GENERAL KNOWLEDGE QUIZ", learnTitle: "Food & Drink Vocabulary", previous: "PREVIOUS", nextCard: "NEXT CARD", back: "BACK TO MODES", foodGallery: "Explore 30 festive food sprites", question: "QUESTION", score: "SCORE", streak: "STREAK", next: "NEXT QUESTION", finish: "SEE MY RESULTS", correct: "Correct!", incorrect: "Not quite!", explanation: "Did you know?", playAgain: "PLAY AGAIN", complete: "Challenge Complete!", result: "Your final score", home: "MAIN MENU", points: "POINTS", outOf: "out of" },
  th: { title: "เกมท้าทายอาหารคริสต์มาส", subtitle: "คุณรู้จักอาหารคริสต์มาสมากแค่ไหน?", learnVocab: "เรียนรู้คำศัพท์อาหารและเครื่องดื่ม", vocabQuiz: "แบบทดสอบคำศัพท์", generalQuiz: "แบบทดสอบความรู้ทั่วไป", learnTitle: "คำศัพท์อาหารและเครื่องดื่ม", previous: "ก่อนหน้า", nextCard: "บัตรถัดไป", back: "กลับไปเลือกโหมด", foodGallery: "ดูภาพอาหารเทศกาลทั้ง 30 ภาพ", question: "คำถาม", score: "คะแนน", streak: "ตอบถูกต่อเนื่อง", next: "คำถามถัดไป", finish: "ดูผลคะแนน", correct: "ถูกต้อง!", incorrect: "ยังไม่ถูก!", explanation: "รู้หรือไม่?", playAgain: "เล่นอีกครั้ง", complete: "จบเกมแล้ว!", result: "คะแนนสุดท้ายของคุณ", home: "เมนูหลัก", points: "คะแนน", outOf: "จาก" },
  zh: { title: "圣诞美食挑战", subtitle: "你对圣诞节美食了解多少？", learnVocab: "学习食物和饮品词汇", vocabQuiz: "词汇测验", generalQuiz: "常识挑战", learnTitle: "食物和饮品词汇", previous: "上一张", nextCard: "下一张", back: "返回模式选择", foodGallery: "查看全部 30 张节日食物图片", question: "问题", score: "得分", streak: "连续答对", next: "下一题", finish: "查看成绩", correct: "答对了！", incorrect: "再试一次！", explanation: "你知道吗？", playAgain: "再玩一次", complete: "挑战完成！", result: "你的最终得分", home: "主菜单", points: "分数", outOf: "满分" }
};

const HOW_TO_PLAY_COPY = {
  en: {
    title: "How to play",
    start: "LET'S GO",
    back: "BACK TO MODES",
    modes: {
      learn: { title: "Food & Drink Vocabulary", steps: ["Browse the illustrated food cards.", "Use Previous and Next to explore all 30 foods and drinks.", "Choose Back to Modes when you are ready for a quiz."] },
      vocabulary: { title: "Vocabulary Quiz", steps: ["Choose the best answer for each food and drink question.", "Earn 100 points for each correct answer.", "Read the explanation, then continue to the next question."] },
      general: { title: "General Knowledge Quiz", steps: ["Answer 15 questions about Christmas meals and traditions.", "Earn 100 points for each correct answer.", "Read the explanation, then continue. Your score appears at the end."] }
    }
  },
  th: {
    title: "วิธีเล่น",
    start: "เริ่มเลย",
    back: "กลับไปเลือกโหมด",
    modes: {
      learn: { title: "คำศัพท์อาหารและเครื่องดื่ม", steps: ["ดูบัตรภาพอาหารและเครื่องดื่ม", "ใช้ปุ่มก่อนหน้าและถัดไปเพื่อดูภาพทั้งหมด 30 รายการ", "เลือกกลับไปเลือกโหมดเมื่อต้องการทำแบบทดสอบ"] },
      vocabulary: { title: "แบบทดสอบคำศัพท์", steps: ["เลือกคำตอบที่ดีที่สุดสำหรับคำถามเกี่ยวกับอาหารและเครื่องดื่ม", "ได้ 100 คะแนนสำหรับคำตอบที่ถูกแต่ละข้อ", "อ่านคำอธิบายแล้วไปยังคำถามถัดไป"] },
      general: { title: "แบบทดสอบความรู้ทั่วไป", steps: ["ตอบคำถาม 15 ข้อเกี่ยวกับอาหารและประเพณีคริสต์มาส", "ได้ 100 คะแนนสำหรับคำตอบที่ถูกแต่ละข้อ", "อ่านคำอธิบายแล้วตอบต่อ คะแนนจะแสดงเมื่อจบเกม"] }
    }
  },
  zh: {
    title: "玩法说明",
    start: "开始游戏",
    back: "返回模式选择",
    modes: {
      learn: { title: "食物和饮品词汇", steps: ["浏览食物和饮品图片卡。", "使用上一张和下一张浏览全部 30 种食物和饮品。", "准备好测验后，选择返回模式。"] },
      vocabulary: { title: "词汇测验", steps: ["为每道食物和饮品题目选择最佳答案。", "每答对一题获得 100 分。", "阅读说明，然后继续下一题。"] },
      general: { title: "常识挑战", steps: ["回答 15 道关于圣诞美食和传统的问题。", "每答对一题获得 100 分。", "阅读说明后继续作答，结束时查看总分。"] }
    }
  }
};

export default function ChristmasFeastChallenge({ onComplete, language = "en" }) {
  const [gameStarted, setGameStarted] = useState(false);
  const [gameFinished, setGameFinished] = useState(false);
  const [gameMode, setGameMode] = useState("general");
  const [vocabularyQuestions, setVocabularyQuestions] = useState([]);
  const [learningIndex, setLearningIndex] = useState(0);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [answerOrders, setAnswerOrders] = useState([]);
  const [instructionMode, setInstructionMode] = useState(null);
  const [seenInstructionModes, setSeenInstructionModes] = useState([]);
  const [howToPlayOpen, setHowToPlayOpen] = useState(false);

  const t = translations[language];
  const activeQuestions = gameMode === "vocabulary" ? vocabularyQuestions : questions;
  const question = activeQuestions[currentQuestion] || questions[0];
  const questionSprite = FOOD_SPRITE_BY_ID[question.spriteId || QUESTION_SPRITE_IDS[currentQuestion]];
  const totalQuestions = activeQuestions.length || questions.length;
  const progress = ((currentQuestion + (selectedAnswer !== null ? 1 : 0)) / totalQuestions) * 100;
  const correctCount = answers.filter((answer) => answer.correct).length;
  const learningItem = FOOD_ITEMS[learningIndex];
  const howToPlayCopy = HOW_TO_PLAY_COPY[language];

  const getQuestionText = (q) => language === "en" ? q.question : q[language];
  const getOptions = (q) => language === "th" ? q.thOptions : language === "zh" ? q.zhOptions : q.options;
  const getExplanation = (q) => language === "th" ? q.thExplanation : language === "zh" ? q.zhExplanation : q.explanation;
  const questionOptions = getOptions(question);
  const answerOrder = answerOrders[currentQuestion] || [0, 1, 2, 3];
  const correctAnswerIndex = answerOrder.indexOf(question.answer);

  const getCategory = (category) => {
    const foodCategory = FOOD_SPRITE_CATEGORIES.find((item) => item.name === category);
    if (foodCategory) {
      if (language === "th") return foodCategory.thName;
      if (language === "zh") return foodCategory.zhName;
    }
    if (language === "th") return { "Christmas Dinner": "อาหารมื้อคริสต์มาส", "Christmas Desserts": "ขนมหวานคริสต์มาส", "Christmas Drinks": "เครื่องดื่มคริสต์มาส", "Christmas Around the World": "คริสต์มาสทั่วโลก" }[category] || category;
    if (language === "zh") return { "Christmas Dinner": "圣诞晚餐", "Christmas Desserts": "圣诞甜点", "Christmas Drinks": "圣诞饮品", "Christmas Around the World": "世界各地的圣诞节" }[category] || category;
    return category;
  };

  const startQuiz = (mode, quizQuestions) => {
    setGameMode(mode);
    setVocabularyQuestions(mode === "vocabulary" ? quizQuestions : []);
    setAnswerOrders(createAnswerOrders(quizQuestions.map(({ answer }) => answer)));
    setGameStarted(true);
    setGameFinished(false);
    setCurrentQuestion(0);
    setSelectedAnswer(null);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setAnswers([]);
  };

  const startGeneralQuiz = () => startQuiz("general", questions);
  const startVocabularyQuiz = () => startQuiz("vocabulary", createVocabularyQuestions());

  const startLearning = () => {
    setGameMode("learn");
    setGameStarted(true);
    setGameFinished(false);
    setLearningIndex(0);
    setSelectedAnswer(null);
  };

  const launchMode = (mode) => {
    if (mode === "learn") startLearning();
    else if (mode === "vocabulary") startVocabularyQuiz();
    else startGeneralQuiz();
  };

  const requestMode = (mode) => {
    if (seenInstructionModes.includes(mode)) {
      launchMode(mode);
      return;
    }
    setInstructionMode(mode);
    setHowToPlayOpen(true);
  };

  const closeHowToPlay = () => {
    setHowToPlayOpen(false);
    setInstructionMode(null);
  };

  const continueFromHowToPlay = () => {
    const mode = instructionMode;
    setHowToPlayOpen(false);
    setInstructionMode(null);
    if (!mode) return;
    setSeenInstructionModes((modes) => modes.includes(mode) ? modes : [...modes, mode]);
    launchMode(mode);
  };

  const returnToModes = () => {
    setGameStarted(false);
    setGameFinished(false);
    setGameMode("general");
    setCurrentQuestion(0);
    setSelectedAnswer(null);
  };

  const startGame = () => {
    if (gameMode === "vocabulary") startVocabularyQuiz();
    else startGeneralQuiz();
  };

  const handleAnswer = (index) => {
    if (selectedAnswer !== null) return;
    setSelectedAnswer(index);
    const isCorrect = index === correctAnswerIndex;
    if (isCorrect) {
      setScore((previous) => previous + 100);
      setStreak((previous) => {
        const nextStreak = previous + 1;
        setBestStreak((best) => Math.max(best, nextStreak));
        return nextStreak;
      });
    } else {
      setStreak(0);
    }
    setAnswers((previous) => [...previous, { question: currentQuestion, selected: index, correct: isCorrect }]);
  };

  const handleNext = () => {
    if (currentQuestion === totalQuestions - 1) {
      const finalCount = answers.filter((answer) => answer.correct).length;
      onComplete?.(finalCount * 100, Math.round((finalCount / totalQuestions) * 100));
      setGameFinished(true);
    } else {
      setCurrentQuestion((previous) => previous + 1);
      setSelectedAnswer(null);
    }
  };

  useEffect(() => {
    if (!gameStarted || gameFinished || gameMode === "learn") return;
    const handleKeyDown = (event) => {
      if (event.key >= "1" && event.key <= "4" && selectedAnswer === null) handleAnswer(Number(event.key) - 1);
      if (event.key === "Enter" && selectedAnswer !== null) handleNext();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  const getResultMessage = () => {
    const percentage = (score / (totalQuestions * 100)) * 100;
    if (percentage === 100) return "Perfect! You're a Christmas food expert!";
    if (percentage >= 80) return "Amazing! You know your Christmas food!";
    if (percentage >= 60) return "Great work! You're learning fast!";
    if (percentage >= 40) return "Good effort! Keep practising!";
    return "Nice try! Play again and improve your score!";
  };

  return (
    <div className="christmas-game">
      <div className="christmas-snow snow-one">❄</div><div className="christmas-snow snow-two">✦</div>
      <div className="christmas-snow snow-three">❄</div><div className="christmas-snow snow-four">✧</div>
      <div className="christmas-snow snow-five">❄</div><div className="christmas-snow snow-six">✦</div>
      <div className="christmas-snow snow-seven">❄</div><div className="christmas-snow snow-eight">✧</div>
      <span className="christmas-festive-float float-gift" aria-hidden="true">🎁</span>
      <span className="christmas-festive-float float-bell" aria-hidden="true">🔔</span>
      <span className="christmas-festive-float float-candy" aria-hidden="true">🍬</span>
      <span className="christmas-festive-float float-holly" aria-hidden="true">🎄</span>
      {!gameStarted ? (
        <main className="christmas-intro">
          <div className="intro-decoration">🎅</div><div className="intro-eyebrow">✨ THE HOLIDAY SPECIAL ✨</div>
          <h1>{t.title}</h1><p>{t.subtitle}</p>
          <div className="intro-food" aria-label="Festive food previews">
            {["roast-turkey", "christmas-pudding", "panettone", "jollof-rice", "ginger-tea"].map((id) => (
              <Image key={id} src={FOOD_SPRITE_BY_ID[id].src} alt={FOOD_SPRITE_BY_ID[id].label} width={512} height={512} unoptimized />
            ))}
          </div>
          <details className="intro-sprite-gallery">
            <summary>{t.foodGallery}</summary>
            <div className="sprite-gallery-categories">
              {FOOD_SPRITE_CATEGORIES.map((category) => (
                <section className="sprite-gallery-category" key={category.name}>
                  <h2>{category.name}</h2>
                  <div>
                    {category.items.map((item) => (
                      <figure key={item.id}>
                        <Image
                          src={FOOD_SPRITE_BY_ID[item.id].src}
                          alt=""
                          width={512}
                          height={512}
                          loading="lazy"
                          decoding="async"
                          unoptimized
                        />
                        <figcaption>{item.label}</figcaption>
                      </figure>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </details>
          <div className="intro-details"><div><strong>15</strong><span>Questions</span></div><div><strong>100</strong><span>Points each</span></div><div><strong>3</strong><span>Languages</span></div></div>
          <div className="intro-mode-actions">
            <button className="christmas-primary-btn" onClick={() => requestMode("learn")}>{t.learnVocab}</button>
            <button className="christmas-primary-btn" onClick={() => requestMode("vocabulary")}>{t.vocabQuiz}</button>
            <button className="christmas-primary-btn" onClick={() => requestMode("general")}>{t.generalQuiz}</button>
          </div>
          <button className="christmas-secondary-btn intro-how-to-play" onClick={() => { setInstructionMode(null); setHowToPlayOpen(true); }}>{howToPlayCopy.title}</button>
          <div className="intro-footer">A little learning. A lot of Christmas cheer.</div>
        </main>
      ) : gameMode === "learn" ? (
        <main className="christmas-learning">
          <div className="intro-eyebrow">{t.learnTitle}</div>
          <div className="learning-counter">{learningIndex + 1} / {FOOD_ITEMS.length}</div>
          <section className="learning-card">
            <Image src={FOOD_SPRITE_BY_ID[learningItem.id].src} alt={learningItem.label} width={512} height={512} unoptimized />
            <div className="learning-category">{getCategory(learningItem.category)}</div>
            <h1>{learningItem.label}</h1>
            {language !== "en" && <p>{learningItem[language]}</p>}
          </section>
          <div className="learning-actions">
            <button className="christmas-secondary-btn" onClick={() => setLearningIndex((index) => Math.max(0, index - 1))} disabled={learningIndex === 0}>{t.previous}</button>
            <button className="christmas-primary-btn" onClick={() => setLearningIndex((index) => Math.min(FOOD_ITEMS.length - 1, index + 1))} disabled={learningIndex === FOOD_ITEMS.length - 1}>{t.nextCard}</button>
          </div>
          <button className="christmas-secondary-btn learning-back" onClick={returnToModes}>{t.back}</button>
        </main>
      ) : gameFinished ? (
        <main className="christmas-results">
          <div className="results-icon">{correctCount >= 12 ? "🏆" : correctCount >= 8 ? "🎁" : "⭐"}</div>
          <div className="intro-eyebrow">✨ HOLIDAY CHAMPION ✨</div><h1>{t.complete}</h1><p>{t.result}</p>
          <div className="final-score"><strong>{score}</strong><span>{t.outOf} {totalQuestions * 100} {t.points}</span></div>
          <div className="results-message">{getResultMessage()}</div>
          <div className="results-stats"><div><strong>{correctCount}/{totalQuestions}</strong><span>Correct answers</span></div><div><strong>{Math.round((correctCount / totalQuestions) * 100)}%</strong><span>Accuracy</span></div><div><strong>{bestStreak}</strong><span>Best streak</span></div></div>
          <button className="christmas-primary-btn" onClick={startGame}>{t.playAgain}<span>↻</span></button>
          <button className="christmas-secondary-btn" onClick={returnToModes}>{t.home}</button>
        </main>
      ) : (
        <main className="christmas-quiz">
          <div className="quiz-mode-label">{gameMode === "vocabulary" ? t.vocabQuiz : t.generalQuiz}</div>
          <div className="quiz-progress"><div style={{ width: `${progress}%` }} /></div>
          <section className="question-card">
            <div className="question-card-header">
              <div className="question-category">🎄 {getCategory(question.category)}</div>
              <div className="quiz-topline">
                <div><span className="quiz-label">{t.question}</span><strong>{currentQuestion + 1}<span> / {totalQuestions}</span></strong></div>
                <div className="quiz-score"><span>⭐ {t.score}</span><strong>{score}</strong></div>
                <div className="quiz-streak"><span>🔥 {t.streak}</span><strong>{streak}</strong></div>
              </div>
            </div>
            {questionSprite && <Image className="question-food-art" src={questionSprite.src} alt={questionSprite.label} width={512} height={512} unoptimized />}
            <div className="question-content">
              <div className="question-number">QUESTION {String(currentQuestion + 1).padStart(2, "0")}</div>
              <h2>{getQuestionText(question)}</h2>
              {language !== "en" && <p className="english-original">{question.question}</p>}
              <div className="answer-grid">
                {answerOrder.map((optionIndex, index) => {
                  const option = questionOptions[optionIndex];
                  let className = "answer-option";
                  if (selectedAnswer !== null) className += index === correctAnswerIndex ? " answer-correct" : index === selectedAnswer ? " answer-incorrect" : " answer-muted";
                  return <button key={index} className={className} onClick={() => handleAnswer(index)} disabled={selectedAnswer !== null}>
                    <span className="answer-letter">{String.fromCharCode(65 + index)}</span>
                    <span className="answer-option-copy">
                      <span>{option}</span>
                      {language !== "en" && <span className="answer-option-english">{question.options[optionIndex]}</span>}
                    </span>
                    {selectedAnswer !== null && index === correctAnswerIndex && <span className="answer-symbol">✓</span>}
                    {selectedAnswer === index && index !== correctAnswerIndex && <span className="answer-symbol">✕</span>}
                  </button>;
                })}
              </div>
              {selectedAnswer !== null && <div className={`answer-feedback ${selectedAnswer === correctAnswerIndex ? "feedback-correct" : "feedback-incorrect"}`}>
                <div className="feedback-heading"><span>{selectedAnswer === correctAnswerIndex ? "🎉" : "💡"}</span><strong>{selectedAnswer === correctAnswerIndex ? t.correct : t.incorrect}</strong></div>
                <p className="feedback-label">{t.explanation}</p><p>{getExplanation(question)}</p>
                <button className="christmas-primary-btn next-btn" onClick={handleNext}>{currentQuestion === totalQuestions - 1 ? t.finish : t.next}<span>→</span></button>
              </div>}
            </div>
          </section>
          <div className="quiz-bottom-note"><span>⌨️</span> Press 1–4 to choose an answer · Enter to continue</div>
        </main>
      )}
      {howToPlayOpen && (
        <div className="christmas-how-to-play-backdrop">
          <section className="christmas-how-to-play-card" role="dialog" aria-modal="true" aria-labelledby="christmas-how-to-play-title">
            <button className="christmas-how-to-play-close" type="button" aria-label={howToPlayCopy.back} onClick={closeHowToPlay}>×</button>
            <div className="intro-eyebrow">🎄</div>
            <h2 id="christmas-how-to-play-title">{howToPlayCopy.title}</h2>
            {(instructionMode ? [instructionMode] : Object.keys(howToPlayCopy.modes)).map((mode) => (
              <section className="christmas-how-to-play-mode" key={mode}>
                <h3>{howToPlayCopy.modes[mode].title}</h3>
                <ol>
                  {howToPlayCopy.modes[mode].steps.map((step) => <li key={step}>{step}</li>)}
                </ol>
              </section>
            ))}
            <button className="christmas-primary-btn" type="button" onClick={instructionMode ? continueFromHowToPlay : closeHowToPlay}>
              {instructionMode ? howToPlayCopy.start : howToPlayCopy.back}
            </button>
          </section>
        </div>
      )}
      <footer className="christmas-footer"><span>❄</span> SPREAD A LITTLE CHRISTMAS CHEER <span>❄</span></footer>
    </div>
  );
}
