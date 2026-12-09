"use client";

import { useEffect, useState } from "react";
import "./christmas-feast.css";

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
  en: { title: "Christmas Feast Challenge", subtitle: "How much do you know about Christmas food?", start: "START CHALLENGE", question: "QUESTION", score: "SCORE", streak: "STREAK", next: "NEXT QUESTION", finish: "SEE MY RESULTS", correct: "Correct!", incorrect: "Not quite!", explanation: "Did you know?", playAgain: "PLAY AGAIN", complete: "Challenge Complete!", result: "Your final score", language: "Translation", off: "English only", thai: "Thai", chinese: "Chinese (Simplified)", home: "MAIN MENU", points: "POINTS", outOf: "out of" },
  th: { title: "เกมท้าทายอาหารคริสต์มาส", subtitle: "คุณรู้จักอาหารคริสต์มาสมากแค่ไหน?", start: "เริ่มเกม", question: "คำถาม", score: "คะแนน", streak: "ตอบถูกต่อเนื่อง", next: "คำถามถัดไป", finish: "ดูผลคะแนน", correct: "ถูกต้อง!", incorrect: "ยังไม่ถูก!", explanation: "รู้หรือไม่?", playAgain: "เล่นอีกครั้ง", complete: "จบเกมแล้ว!", result: "คะแนนสุดท้ายของคุณ", language: "คำแปล", off: "ภาษาอังกฤษเท่านั้น", thai: "ภาษาไทย", chinese: "ภาษาจีน (ตัวย่อ)", home: "เมนูหลัก", points: "คะแนน", outOf: "จาก" },
  zh: { title: "圣诞美食挑战", subtitle: "你对圣诞节美食了解多少？", start: "开始挑战", question: "问题", score: "得分", streak: "连续答对", next: "下一题", finish: "查看成绩", correct: "答对了！", incorrect: "再试一次！", explanation: "你知道吗？", playAgain: "再玩一次", complete: "挑战完成！", result: "你的最终得分", language: "翻译", off: "仅英语", thai: "泰语", chinese: "简体中文", home: "主菜单", points: "分数", outOf: "满分" }
};

export default function ChristmasFeastChallenge({ onComplete }) {
  const [language, setLanguage] = useState("en");
  const [gameStarted, setGameStarted] = useState(false);
  const [gameFinished, setGameFinished] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [answers, setAnswers] = useState([]);

  const t = translations[language];
  const question = questions[currentQuestion];
  const totalQuestions = questions.length;
  const progress = ((currentQuestion + (selectedAnswer !== null ? 1 : 0)) / totalQuestions) * 100;
  const correctCount = answers.filter((answer) => answer.correct).length;

  const getQuestionText = (q) => language === "en" ? q.question : q[language];
  const getOptions = (q) => language === "th" ? q.thOptions : language === "zh" ? q.zhOptions : q.options;
  const getExplanation = (q) => language === "th" ? q.thExplanation : language === "zh" ? q.zhExplanation : q.explanation;

  const getCategory = (category) => {
    if (language === "th") return { "Christmas Dinner": "อาหารมื้อคริสต์มาส", "Christmas Desserts": "ขนมหวานคริสต์มาส", "Christmas Drinks": "เครื่องดื่มคริสต์มาส", "Christmas Around the World": "คริสต์มาสทั่วโลก" }[category] || category;
    if (language === "zh") return { "Christmas Dinner": "圣诞晚餐", "Christmas Desserts": "圣诞甜点", "Christmas Drinks": "圣诞饮品", "Christmas Around the World": "世界各地的圣诞节" }[category] || category;
    return category;
  };

  const startGame = () => {
    setGameStarted(true);
    setGameFinished(false);
    setCurrentQuestion(0);
    setSelectedAnswer(null);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setAnswers([]);
  };

  const handleAnswer = (index) => {
    if (selectedAnswer !== null) return;
    setSelectedAnswer(index);
    const isCorrect = index === question.answer;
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
      const finalCount = [...answers, { correct: selectedAnswer === question.answer }].filter((answer) => answer.correct).length;
      onComplete?.(finalCount * 100, Math.round((finalCount / totalQuestions) * 100));
      setGameFinished(true);
    } else {
      setCurrentQuestion((previous) => previous + 1);
      setSelectedAnswer(null);
    }
  };

  useEffect(() => {
    if (!gameStarted || gameFinished) return;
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
      <header className="christmas-header">
        <div className="christmas-brand"><span className="christmas-brand-icon">🎄</span><span>BORED ACADEMY</span></div>
        <label className="language-control"><span>🌐 {t.language}</span><select value={language} onChange={(event) => setLanguage(event.target.value)}>
          <option value="en">{translations.en.off}</option><option value="th">{translations.en.thai}</option><option value="zh">{translations.en.chinese}</option>
        </select></label>
      </header>

      {!gameStarted ? (
        <main className="christmas-intro">
          <div className="intro-decoration">🎅</div><div className="intro-eyebrow">✨ THE HOLIDAY SPECIAL ✨</div>
          <h1>{t.title}</h1><p>{t.subtitle}</p>
          <div className="intro-food"><span>🍗</span><span>🍪</span><span>🍰</span><span>🍊</span><span>☕</span></div>
          <div className="intro-details"><div><strong>15</strong><span>Questions</span></div><div><strong>100</strong><span>Points each</span></div><div><strong>3</strong><span>Languages</span></div></div>
          <button className="christmas-primary-btn" onClick={startGame}>{t.start}<span>→</span></button>
          <div className="intro-footer">A little learning. A lot of Christmas cheer.</div>
        </main>
      ) : gameFinished ? (
        <main className="christmas-results">
          <div className="results-icon">{correctCount >= 12 ? "🏆" : correctCount >= 8 ? "🎁" : "⭐"}</div>
          <div className="intro-eyebrow">✨ HOLIDAY CHAMPION ✨</div><h1>{t.complete}</h1><p>{t.result}</p>
          <div className="final-score"><strong>{score}</strong><span>{t.outOf} {totalQuestions * 100} {t.points}</span></div>
          <div className="results-message">{getResultMessage()}</div>
          <div className="results-stats"><div><strong>{correctCount}/{totalQuestions}</strong><span>Correct answers</span></div><div><strong>{Math.round((correctCount / totalQuestions) * 100)}%</strong><span>Accuracy</span></div><div><strong>{bestStreak}</strong><span>Best streak</span></div></div>
          <button className="christmas-primary-btn" onClick={startGame}>{t.playAgain}<span>↻</span></button>
          <button className="christmas-secondary-btn" onClick={() => setGameStarted(false)}>{t.home}</button>
        </main>
      ) : (
        <main className="christmas-quiz">
          <div className="quiz-topline">
            <div><span className="quiz-label">{t.question}</span><strong>{currentQuestion + 1}<span> / {totalQuestions}</span></strong></div>
            <div className="quiz-score"><span>⭐ {t.score}</span><strong>{score}</strong></div>
            <div className="quiz-streak"><span>🔥 {t.streak}</span><strong>{streak}</strong></div>
          </div>
          <div className="quiz-progress"><div style={{ width: `${progress}%` }} /></div>
          <section className="question-card">
            <div className="question-category">🎄 {getCategory(question.category)}</div>
            <div className="question-number">QUESTION {String(currentQuestion + 1).padStart(2, "0")}</div>
            <h2>{getQuestionText(question)}</h2>
            {language !== "en" && <p className="english-original">{question.question}</p>}
            <div className="answer-grid">
              {getOptions(question).map((option, index) => {
                let className = "answer-option";
                if (selectedAnswer !== null) className += index === question.answer ? " answer-correct" : index === selectedAnswer ? " answer-incorrect" : " answer-muted";
                return <button key={index} className={className} onClick={() => handleAnswer(index)} disabled={selectedAnswer !== null}>
                  <span className="answer-letter">{String.fromCharCode(65 + index)}</span><span>{option}</span>
                  {selectedAnswer !== null && index === question.answer && <span className="answer-symbol">✓</span>}
                  {selectedAnswer === index && index !== question.answer && <span className="answer-symbol">✕</span>}
                </button>;
              })}
            </div>
            {selectedAnswer !== null && <div className={`answer-feedback ${selectedAnswer === question.answer ? "feedback-correct" : "feedback-incorrect"}`}>
              <div className="feedback-heading"><span>{selectedAnswer === question.answer ? "🎉" : "💡"}</span><strong>{selectedAnswer === question.answer ? t.correct : t.incorrect}</strong></div>
              <p className="feedback-label">{t.explanation}</p><p>{getExplanation(question)}</p>
              <button className="christmas-primary-btn next-btn" onClick={handleNext}>{currentQuestion === totalQuestions - 1 ? t.finish : t.next}<span>→</span></button>
            </div>}
          </section>
          <div className="quiz-bottom-note"><span>⌨️</span> Press 1–4 to choose an answer · Enter to continue</div>
        </main>
      )}
      <footer className="christmas-footer"><span>❄</span> SPREAD A LITTLE CHRISTMAS CHEER <span>❄</span></footer>
    </div>
  );
}
