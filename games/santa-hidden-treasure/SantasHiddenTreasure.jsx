'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import {
  createHatBoard,
  HAT_COUNT,
  HIDDEN_BOMB_COUNT,
  HIDDEN_CANE_COUNT,
  HIDDEN_EMPTY_COUNT,
  HIDDEN_STEAL_COUNT,
  WINNING_SCORE,
  resolveHatPick,
} from './santaHiddenTreasureLogic.mjs';
import './santasHiddenTreasure.css';

const TEAM_COLORS = ['#15ad5b', '#f4ad00', '#08a9e0'];
const TEAM_DEFAULTS = ['Team 1', 'Team 2', 'Team 3'];
const QUESTIONS = [
  { prompt: 'In which month is Christmas celebrated?', answers: ['December', 'June', 'September'], correct: 0 },
  { prompt: 'What do many people decorate at Christmas?', answers: ['A Christmas tree', 'A school bus', 'A mailbox'], correct: 0 },
  { prompt: 'What does Santa wear on his head?', answers: ['A red hat', 'A yellow helmet', 'A blue crown'], correct: 0 },
  { prompt: 'Which animals pull Santa’s sleigh?', answers: ['Reindeer', 'Tigers', 'Penguins'], correct: 0 },
  { prompt: 'What do people sometimes hang by the fireplace?', answers: ['Stockings', 'Gloves', 'Backpacks'], correct: 0 },
  { prompt: 'What colour is Rudolph’s nose?', answers: ['Red', 'Green', 'Purple'], correct: 0 },
  { prompt: 'What do people put on a Christmas tree to make it shine?', answers: ['Lights', 'Shoes', 'Spoons'], correct: 0 },
  { prompt: 'What is another word for a Christmas gift?', answers: ['A present', 'A blanket', 'A letter'], correct: 0 },
  { prompt: 'What do people sing together at Christmas?', answers: ['Carols', 'Lullabies', 'Anthems'], correct: 0 },
  { prompt: 'Which treat is shaped like a hook and often red and white?', answers: ['A candy cane', 'A cookie', 'A cupcake'], correct: 0 },
  { prompt: 'What does Santa ride in to travel through the sky?', answers: ['A sleigh', 'A bicycle', 'A boat'], correct: 0 },
  { prompt: 'Where does Santa live in many Christmas stories?', answers: ['The North Pole', 'The South Pole', 'The desert'], correct: 0 },
  { prompt: 'What do bells do?', answers: ['Ring', 'Melt', 'Whisper'], correct: 0 },
  { prompt: 'When is Christmas Eve?', answers: ['The day before Christmas', 'The day after Christmas', 'A week after Christmas'], correct: 0 },
  { prompt: 'What do people use to wrap a present?', answers: ['Wrapping paper', 'A towel', 'A map'], correct: 0 },
  { prompt: 'What is often placed at the top of a Christmas tree?', answers: ['A star', 'A shoe', 'A book'], correct: 0 },
  { prompt: 'What is a snowman usually made from?', answers: ['Snow', 'Sand', 'Leaves'], correct: 0 },
  { prompt: 'What can you send to wish someone a merry Christmas?', answers: ['A greeting card', 'A shopping list', 'A homework sheet'], correct: 0 },
  { prompt: 'Which warm drink do people often enjoy in winter?', answers: ['Hot chocolate', 'Lemonade', 'Iced tea'], correct: 0 },
  { prompt: 'What is a gingerbread house usually made from?', answers: ['Gingerbread', 'Cheese', 'Rice'], correct: 0 },
  { prompt: 'Which greeting do people use at Christmas?', answers: ['Merry Christmas!', 'Good morning only!', 'Happy Halloween!'], correct: 0 },
  { prompt: 'What does Santa carry presents in?', answers: ['A sack', 'A suitcase', 'A basket of flowers'], correct: 0 },
  { prompt: 'Where are presents often placed before they are opened?', answers: ['Under the tree', 'On the roof', 'In the bath'], correct: 0 },
  { prompt: 'What do many children open on Christmas morning?', answers: ['Presents', 'Classroom windows', 'Umbrellas'], correct: 0 },
  { prompt: 'What shape is a Christmas wreath?', answers: ['A circle', 'A square', 'A triangle'], correct: 0 },
  { prompt: 'What can you build outside when there is enough snow?', answers: ['A snowman', 'A sandcastle', 'A treehouse'], correct: 0 },
  { prompt: 'What colour are holly berries usually shown as?', answers: ['Red', 'Blue', 'White'], correct: 0 },
  { prompt: 'What do elves help Santa make in many stories?', answers: ['Toys', 'Cars', 'Sandwiches'], correct: 0 },
];

const QUESTION_TRANSLATIONS = {
  th: [
    { prompt: 'วันคริสต์มาสตรงกับเดือนใด?', answers: ['ธันวาคม', 'มิถุนายน', 'กันยายน'] },
    { prompt: 'ผู้คนจำนวนมากตกแต่งอะไรในวันคริสต์มาส?', answers: ['ต้นคริสต์มาส', 'รถโรงเรียน', 'ตู้จดหมาย'] },
    { prompt: 'ซานต้าสวมอะไรบนศีรษะ?', answers: ['หมวกสีแดง', 'หมวกนิรภัยสีเหลือง', 'มงกุฎสีน้ำเงิน'] },
    { prompt: 'สัตว์ชนิดใดลากเลื่อนของซานต้า?', answers: ['กวางเรนเดียร์', 'เสือ', 'เพนกวิน'] },
    { prompt: 'ผู้คนมักแขวนอะไรไว้ข้างเตาผิง?', answers: ['ถุงเท้า', 'ถุงมือ', 'กระเป๋าเป้'] },
    { prompt: 'จมูกของรูดอล์ฟมีสีอะไร?', answers: ['สีแดง', 'สีเขียว', 'สีม่วง'] },
    { prompt: 'ผู้คนใส่อะไรบนต้นคริสต์มาสเพื่อให้ส่องแสง?', answers: ['ไฟประดับ', 'รองเท้า', 'ช้อน'] },
    { prompt: 'คำอื่นที่ใช้เรียกของขวัญคริสต์มาสคืออะไร?', answers: ['ของขวัญ', 'ผ้าห่ม', 'จดหมาย'] },
    { prompt: 'ผู้คนร้องเพลงอะไรด้วยกันในวันคริสต์มาส?', answers: ['เพลงแครอล', 'เพลงกล่อมเด็ก', 'เพลงชาติ'] },
    { prompt: 'ขนมชนิดใดมีรูปร่างเหมือนตะขอและมักเป็นสีแดงสลับขาว?', answers: ['ลูกอมไม้เท้า', 'คุกกี้', 'คัพเค้ก'] },
    { prompt: 'ซานต้าขี่อะไรเดินทางไปบนท้องฟ้า?', answers: ['รถเลื่อน', 'จักรยาน', 'เรือ'] },
    { prompt: 'ในเรื่องราวคริสต์มาสหลายเรื่อง ซานต้าอาศัยอยู่ที่ไหน?', answers: ['ขั้วโลกเหนือ', 'ขั้วโลกใต้', 'ทะเลทราย'] },
    { prompt: 'ระฆังทำอะไร?', answers: ['ส่งเสียงดัง', 'ละลาย', 'กระซิบ'] },
    { prompt: 'วันคริสต์มาสอีฟคือวันใด?', answers: ['วันก่อนวันคริสต์มาส', 'วันหลังวันคริสต์มาส', 'หนึ่งสัปดาห์หลังวันคริสต์มาส'] },
    { prompt: 'ผู้คนใช้อะไรห่อของขวัญ?', answers: ['กระดาษห่อของขวัญ', 'ผ้าขนหนู', 'แผนที่'] },
    { prompt: 'สิ่งใดมักวางไว้บนยอดต้นคริสต์มาส?', answers: ['ดาว', 'รองเท้า', 'หนังสือ'] },
    { prompt: 'มนุษย์หิมะมักทำจากอะไร?', answers: ['หิมะ', 'ทราย', 'ใบไม้'] },
    { prompt: 'คุณส่งสิ่งใดเพื่ออวยพรให้ใครสักคนสุขสันต์วันคริสต์มาสได้?', answers: ['การ์ดอวยพร', 'รายการซื้อของ', 'การบ้าน'] },
    { prompt: 'เครื่องดื่มอุ่นชนิดใดที่ผู้คนนิยมดื่มในฤดูหนาว?', answers: ['ช็อกโกแลตร้อน', 'น้ำมะนาว', 'ชาเย็น'] },
    { prompt: 'บ้านขนมปังขิงมักทำจากอะไร?', answers: ['ขนมปังขิง', 'ชีส', 'ข้าว'] },
    { prompt: 'ผู้คนใช้คำทักทายใดในวันคริสต์มาส?', answers: ['สุขสันต์วันคริสต์มาส!', 'อรุณสวัสดิ์เท่านั้น!', 'สุขสันต์วันฮาโลวีน!'] },
    { prompt: 'ซานต้าใส่ของขวัญไว้ในอะไร?', answers: ['ถุง', 'กระเป๋าเดินทาง', 'ตะกร้าดอกไม้'] },
    { prompt: 'ก่อนเปิดของขวัญ ผู้คนมักวางของขวัญไว้ที่ไหน?', answers: ['ใต้ต้นคริสต์มาส', 'บนหลังคา', 'ในอ่างอาบน้ำ'] },
    { prompt: 'เด็ก ๆ หลายคนเปิดอะไรในเช้าวันคริสต์มาส?', answers: ['ของขวัญ', 'หน้าต่างห้องเรียน', 'ร่ม'] },
    { prompt: 'พวงหรีดคริสต์มาสมีรูปร่างอย่างไร?', answers: ['วงกลม', 'สี่เหลี่ยมจัตุรัส', 'สามเหลี่ยม'] },
    { prompt: 'เมื่อมีหิมะมากพอ คุณสร้างอะไรข้างนอกได้?', answers: ['มนุษย์หิมะ', 'ปราสาททราย', 'บ้านต้นไม้'] },
    { prompt: 'ลูกฮอลลีมักมีสีอะไรในภาพวาด?', answers: ['สีแดง', 'สีน้ำเงิน', 'สีขาว'] },
    { prompt: 'ในเรื่องราวหลายเรื่อง เอลฟ์ช่วยซานต้าทำอะไร?', answers: ['ของเล่น', 'รถยนต์', 'แซนด์วิช'] },
  ],
  zh: [
    { prompt: '圣诞节是在哪个月庆祝的？', answers: ['十二月', '六月', '九月'] },
    { prompt: '许多人会在圣诞节装饰什么？', answers: ['圣诞树', '校车', '邮箱'] },
    { prompt: '圣诞老人头上戴着什么？', answers: ['红色帽子', '黄色头盔', '蓝色皇冠'] },
    { prompt: '什么动物拉着圣诞老人的雪橇？', answers: ['驯鹿', '老虎', '企鹅'] },
    { prompt: '人们有时会在壁炉旁挂什么？', answers: ['长袜', '手套', '背包'] },
    { prompt: '鲁道夫的鼻子是什么颜色？', answers: ['红色', '绿色', '紫色'] },
    { prompt: '人们在圣诞树上挂什么让它发光？', answers: ['彩灯', '鞋子', '勺子'] },
    { prompt: '圣诞礼物还可以怎么称呼？', answers: ['礼物', '毯子', '信件'] },
    { prompt: '人们在圣诞节会一起唱什么歌？', answers: ['圣诞颂歌', '摇篮曲', '国歌'] },
    { prompt: '哪种糖果像钩子，通常是红白相间的？', answers: ['拐杖糖', '饼干', '纸杯蛋糕'] },
    { prompt: '圣诞老人乘坐什么在天空中旅行？', answers: ['雪橇', '自行车', '船'] },
    { prompt: '许多圣诞故事里，圣诞老人住在哪里？', answers: ['北极', '南极', '沙漠'] },
    { prompt: '铃铛会做什么？', answers: ['发出铃声', '融化', '低语'] },
    { prompt: '平安夜是哪一天？', answers: ['圣诞节前一天', '圣诞节后一天', '圣诞节后一周'] },
    { prompt: '人们用什么来包装礼物？', answers: ['包装纸', '毛巾', '地图'] },
    { prompt: '圣诞树顶上通常会放什么？', answers: ['星星', '鞋子', '书'] },
    { prompt: '雪人通常是用什么做的？', answers: ['雪', '沙子', '树叶'] },
    { prompt: '你可以寄什么来祝别人圣诞快乐？', answers: ['贺卡', '购物清单', '作业纸'] },
    { prompt: '人们冬天常喝哪种热饮？', answers: ['热巧克力', '柠檬水', '冰茶'] },
    { prompt: '姜饼屋通常是用什么做的？', answers: ['姜饼', '奶酪', '米饭'] },
    { prompt: '人们在圣诞节会说哪句问候语？', answers: ['圣诞快乐！', '只说早上好！', '万圣节快乐！'] },
    { prompt: '圣诞老人用什么装礼物？', answers: ['大袋子', '手提箱', '花篮'] },
    { prompt: '礼物打开前通常放在哪里？', answers: ['圣诞树下', '屋顶上', '浴缸里'] },
    { prompt: '许多孩子在圣诞节早上会打开什么？', answers: ['礼物', '教室窗户', '雨伞'] },
    { prompt: '圣诞花环通常是什么形状？', answers: ['圆形', '正方形', '三角形'] },
    { prompt: '雪足够多时，你可以在户外堆什么？', answers: ['雪人', '沙堡', '树屋'] },
    { prompt: '冬青果通常被画成什么颜色？', answers: ['红色', '蓝色', '白色'] },
    { prompt: '许多故事里，精灵帮助圣诞老人制作什么？', answers: ['玩具', '汽车', '三明治'] },
  ],
};

const NUMBER_FORMATTERS = {
  en: new Intl.NumberFormat('en'),
  th: new Intl.NumberFormat('th-TH-u-nu-thai'),
  zh: new Intl.NumberFormat('zh-CN'),
};

function formatNumber(number, language) {
  return NUMBER_FORMATTERS[language].format(number);
}

function formatHatNumber(number) {
  return String(number);
}

const COPY = {
  en: {
    number: (value) => formatNumber(value, 'en'),
    title: 'Santa’s Hidden Treasure',
    welcomeEyebrow: 'A festive team treasure hunt',
    welcomeCopy: `Find ${formatNumber(WINNING_SCORE, 'en')} candy canes to win. Across ${formatNumber(HAT_COUNT, 'en')} hats, there are ${formatNumber(HIDDEN_CANE_COUNT, 'en')} candy canes, ${formatNumber(HIDDEN_BOMB_COUNT, 'en')} bombs, ${formatNumber(HIDDEN_EMPTY_COUNT, 'en')} empty hats, and ${formatNumber(HIDDEN_STEAL_COUNT, 'en')} ninja steals.`,
    play: 'Play',
    chooseMode: 'Choose game mode',
    eslMode: 'ESL mode',
    eslDescription: 'Answer a Christmas question before each hat pick.',
    regularMode: 'Regular mode',
    regularDescription: 'Take turns picking hats without questions.',
    team: (number) => `Team ${formatNumber(number, 'en')}`,
    start: 'Start the hunt',
    scores: 'Team scores',
    canes: 'canes',
    turn: (team) => `${team}’s turn`,
    wins: (team) => `${team} wins!`,
    teamProgress: (score, total) => `Leading team: ${formatNumber(score, 'en')} / ${formatNumber(total, 'en')} candy canes`,
    pickAfterAnswer: 'Santa hats. Choose one after answering correctly.',
    pickTurn: (team) => `Santa hats. Choose one on ${team}’s turn.`,
    revealed: (number, prize) => `Hat ${formatHatNumber(number)} revealed: ${{ cane: 'candy cane', bomb: 'bomb (−1 candy cane)', empty: 'empty', steal: 'ninja steal' }[prize]}`,
    chooseHat: (number) => `Choose Santa hat ${formatHatNumber(number)}`,
    correctPick: 'Correct! Choose one of the Santa hats.',
    nextTurn: (team) => `${team}, answer the question to earn a hat pick.`,
    chooseTurn: (team) => `${team}, choose a covered Santa hat.`,
    correct: 'Correct!',
    chooseHatReady: 'Continue to choose a hat',
    wrong: (answer) => `Incorrect. The correct answer is “${answer}”.`,
    foundCane: (team) => `${team} found a candy cane!`,
    foundBomb: (team, lostCane) => lostCane ? `${team} found a bomb and lost 1 candy cane.` : `${team} found a bomb, but had no candy canes to lose.`,
    stoleCane: (team, victim) => `${team} stole a candy cane from ${victim}!`,
    nothingToSteal: 'The ninja found no candy canes to steal.',
    noCane: 'No candy cane under this hat.',
    foundWinningCane: (team) => `${team} reached ${formatNumber(WINNING_SCORE, 'en')} candy canes and won!`,
    passing: 'Passing the turn…',
    continue: 'Continue to next team',
    questionTab: 'QUESTIONS',
    questionPanel: 'Question panel',
    rulesPanel: 'Game rules',
    close: 'Close panel',
    yourTurn: (team) => `${team} · YOUR TURN`,
    answerForPick: 'Answer to earn a hat pick',
    answerHint: 'One question, then one hat.',
    pickHint: 'Correct! Tap any covered hat.',
    passingHint: 'Passing the turn…',
    howToPlay: 'HOW TO PLAY',
    goal: `Be the first team to find ${formatNumber(WINNING_SCORE, 'en')} candy canes`,
    eslRule: 'Answer a Christmas question to earn one hat pick.',
    regularRule: 'Teams take turns picking one covered Santa hat.',
    findRule: 'Candy cane: +1. Bomb: −1. Empty hat: no change. Ninja: steal 1 candy cane from the team with the most.',
    winRule: `The first team to find ${formatNumber(WINNING_SCORE, 'en')} candy canes wins.`,
    keepPlaying: `There are ${formatNumber(HIDDEN_CANE_COUNT, 'en')} candy canes, ${formatNumber(HIDDEN_BOMB_COUNT, 'en')} bombs, ${formatNumber(HIDDEN_EMPTY_COUNT, 'en')} empty hats, and ${formatNumber(HIDDEN_STEAL_COUNT, 'en')} ninja steals among the ${formatNumber(HAT_COUNT, 'en')} hats.`,
    allFound: 'Round complete!',
    winnerTitle: (team) => `${team} wins the treasure hunt!`,
    winnerCopy: (count) => `Your team found ${formatNumber(count, 'en')} candy canes and won the round.`,
    playAgain: 'Play again',
    teamName: (number) => `Team ${formatNumber(number, 'en')} name`,
  },
  th: {
    number: (value) => formatNumber(value, 'th'),
    title: 'ขุมทรัพย์ที่ซ่อนอยู่ของซานต้า',
    welcomeEyebrow: 'เกมตามล่าขุมทรัพย์แสนสนุกเป็นทีม',
    welcomeCopy: `หาลูกอมไม้เท้า ${formatNumber(WINNING_SCORE, 'th')} ชิ้นเพื่อชนะ ในหมวก ${formatNumber(HAT_COUNT, 'th')} ใบมีลูกอมไม้เท้า ${formatNumber(HIDDEN_CANE_COUNT, 'th')} ชิ้น ระเบิด ${formatNumber(HIDDEN_BOMB_COUNT, 'th')} ลูก หมวกว่าง ${formatNumber(HIDDEN_EMPTY_COUNT, 'th')} ใบ และนินจาขโมย ${formatNumber(HIDDEN_STEAL_COUNT, 'th')} ตัว`,
    play: 'เริ่มเกม',
    chooseMode: 'เลือกโหมดเกม',
    eslMode: 'โหมดภาษาอังกฤษ',
    eslDescription: 'ตอบคำถามคริสต์มาสก่อนเลือกหมวกแต่ละครั้ง',
    regularMode: 'โหมดปกติ',
    regularDescription: 'ผลัดกันเลือกหมวกโดยไม่มีคำถาม',
    team: (number) => `ทีม ${formatNumber(number, 'th')}`,
    start: 'เริ่มตามล่า',
    scores: 'คะแนนทีม',
    canes: 'ชิ้น',
    turn: (team) => `ตาของ${team}`,
    wins: (team) => `${team} ชนะ!`,
    teamProgress: (score, total) => `ทีมที่นำ: ${formatNumber(score, 'th')} / ${formatNumber(total, 'th')} ชิ้น`,
    pickAfterAnswer: 'หมวกซานต้า เลือกหนึ่งใบหลังตอบถูก',
    pickTurn: (team) => `หมวกซานต้า เลือกหนึ่งใบเมื่อถึงตาของ${team}`,
    revealed: (number, prize) => `เปิดหมวกใบที่ ${formatHatNumber(number)}: ${{ cane: 'ลูกอมไม้เท้า', bomb: 'ระเบิด (−1 ชิ้น)', empty: 'ว่างเปล่า', steal: 'นินจาขโมยลูกอม' }[prize]}`,
    chooseHat: (number) => `เลือกหมวกซานต้าใบที่ ${formatHatNumber(number)}`,
    correctPick: 'ตอบถูก! เลือกหมวกซานต้าหนึ่งใบ',
    nextTurn: (team) => `${team} ตอบคำถามเพื่อรับสิทธิ์เลือกหมวก`,
    chooseTurn: (team) => `${team} เลือกหมวกซานต้าที่ยังไม่เปิด`,
    correct: 'ถูกต้อง!',
    chooseHatReady: 'ไปเลือกหมวก',
    wrong: (answer) => `ตอบไม่ถูก คำตอบที่ถูกคือ “${answer}”`,
    foundCane: (team) => `${team} พบลูกอมไม้เท้า!`,
    foundBomb: (team, lostCane) => lostCane ? `${team} เจอระเบิดและเสียลูกอมไม้เท้า 1 ชิ้น` : `${team} เจอระเบิด แต่ไม่มีลูกอมไม้เท้าให้เสีย`,
    stoleCane: (team, victim) => `${team} ขโมยลูกอมไม้เท้าจาก${victim}!`,
    nothingToSteal: 'นินจาไม่พบลูกอมไม้เท้าให้ขโมย',
    noCane: 'ไม่มีลูกอมไม้เท้าใต้หมวกใบนี้',
    foundWinningCane: (team) => `${team} มีลูกอมไม้เท้าครบ ${formatNumber(WINNING_SCORE, 'th')} ชิ้นและชนะ!`,
    passing: 'กำลังเปลี่ยนตา…',
    continue: 'ไปยังทีมถัดไป',
    questionTab: 'คำถาม',
    questionPanel: 'แผงคำถาม',
    rulesPanel: 'กติกาเกม',
    close: 'ปิดแผง',
    yourTurn: (team) => `${team} · ตาของคุณ`,
    answerForPick: 'ตอบคำถามเพื่อเลือกหมวก',
    answerHint: 'หนึ่งคำถาม แล้วเลือกหนึ่งหมวก',
    pickHint: 'ตอบถูกแล้ว! แตะหมวกใบใดก็ได้ที่ยังไม่เปิด',
    passingHint: 'กำลังเปลี่ยนตา…',
    howToPlay: 'วิธีเล่น',
    goal: `ทีมแรกที่พบลูกอมไม้เท้า ${formatNumber(WINNING_SCORE, 'th')} ชิ้นเป็นผู้ชนะ`,
    eslRule: 'ตอบคำถามคริสต์มาสเพื่อรับสิทธิ์เลือกหมวกหนึ่งใบ',
    regularRule: 'ทีมผลัดกันเลือกหมวกซานต้าที่ยังไม่เปิดทีมละหนึ่งใบ',
    findRule: 'ลูกอมไม้เท้า: +1 ระเบิด: −1 หมวกว่าง: ไม่เปลี่ยนแปลง นินจา: ขโมยลูกอม 1 ชิ้นจากทีมที่มีมากที่สุด',
    winRule: `ทีมแรกที่พบลูกอมไม้เท้า ${formatNumber(WINNING_SCORE, 'th')} ชิ้นเป็นผู้ชนะ`,
    keepPlaying: `ในหมวก ${formatNumber(HAT_COUNT, 'th')} ใบมีลูกอมไม้เท้า ${formatNumber(HIDDEN_CANE_COUNT, 'th')} ชิ้น ระเบิด ${formatNumber(HIDDEN_BOMB_COUNT, 'th')} ลูก หมวกว่าง ${formatNumber(HIDDEN_EMPTY_COUNT, 'th')} ใบ และนินจาขโมย ${formatNumber(HIDDEN_STEAL_COUNT, 'th')} ตัว`,
    allFound: 'จบรอบแล้ว!',
    winnerTitle: (team) => `${team} ชนะการตามล่าขุมทรัพย์!`,
    winnerCopy: (count) => `ทีมของคุณพบลูกอมไม้เท้า ${formatNumber(count, 'th')} ชิ้นและชนะรอบนี้`,
    playAgain: 'เล่นอีกครั้ง',
    teamName: (number) => `ชื่อทีม ${formatNumber(number, 'th')}`,
  },
  zh: {
    number: (value) => formatNumber(value, 'zh'),
    title: '圣诞老人的隐藏宝藏',
    welcomeEyebrow: '欢乐的团队寻宝游戏',
    welcomeCopy: `找到 ${formatNumber(WINNING_SCORE, 'zh')} 根拐杖糖即可获胜。${formatNumber(HAT_COUNT, 'zh')} 顶帽子里有 ${formatNumber(HIDDEN_CANE_COUNT, 'zh')} 根拐杖糖、${formatNumber(HIDDEN_BOMB_COUNT, 'zh')} 个炸弹、${formatNumber(HIDDEN_EMPTY_COUNT, 'zh')} 顶空帽子和 ${formatNumber(HIDDEN_STEAL_COUNT, 'zh')} 个忍者偷糖。`,
    play: '开始游戏',
    chooseMode: '选择游戏模式',
    eslMode: '英语学习模式',
    eslDescription: '每次选择帽子前先回答一道圣诞问题。',
    regularMode: '普通模式',
    regularDescription: '轮流选择帽子，无需回答问题。',
    team: (number) => `第 ${formatNumber(number, 'zh')} 队`,
    start: '开始寻宝',
    scores: '队伍得分',
    canes: '根',
    turn: (team) => `${team}回合`,
    wins: (team) => `${team}获胜！`,
    teamProgress: (score, total) => `领先队伍：${formatNumber(score, 'zh')} / ${formatNumber(total, 'zh')} 根拐杖糖`,
    pickAfterAnswer: '圣诞帽。答对后选择一顶。',
    pickTurn: (team) => `圣诞帽。轮到${team}时选择一顶。`,
    revealed: (number, prize) => `已揭开第 ${formatHatNumber(number)} 顶帽子：${{ cane: '拐杖糖', bomb: '炸弹（−1 根）', empty: '空帽子', steal: '忍者偷糖' }[prize]}`,
    chooseHat: (number) => `选择第 ${formatHatNumber(number)} 顶圣诞帽`,
    correctPick: '答对了！选择一顶圣诞帽。',
    nextTurn: (team) => `${team}，回答问题即可选择一顶帽子。`,
    chooseTurn: (team) => `${team}，选择一顶未揭开的圣诞帽。`,
    correct: '答对了！',
    chooseHatReady: '继续选择帽子',
    wrong: (answer) => `回答错误。正确答案是“${answer}”。`,
    foundCane: (team) => `${team}找到了一根拐杖糖！`,
    foundBomb: (team, lostCane) => lostCane ? `${team}踩到炸弹，失去一根拐杖糖。` : `${team}踩到炸弹，但没有拐杖糖可失去。`,
    stoleCane: (team, victim) => `${team}从${victim}那里偷走了一根拐杖糖！`,
    nothingToSteal: '忍者没有找到可以偷的拐杖糖。',
    noCane: '这顶帽子下面没有拐杖糖。',
    foundWinningCane: (team) => `${team}凑齐了 ${formatNumber(WINNING_SCORE, 'zh')} 根拐杖糖并获胜！`,
    passing: '正在轮换回合…',
    continue: '继续到下一队',
    questionTab: '问题',
    questionPanel: '问题面板',
    rulesPanel: '游戏规则',
    close: '关闭面板',
    yourTurn: (team) => `${team} · 你的回合`,
    answerForPick: '回答问题以选择帽子',
    answerHint: '回答一个问题，然后选一顶帽子。',
    pickHint: '答对了！点击任意一顶未揭开的帽子。',
    passingHint: '正在轮换回合…',
    howToPlay: '玩法说明',
    goal: `最先找到 ${formatNumber(WINNING_SCORE, 'zh')} 根拐杖糖的队伍获胜`,
    eslRule: '回答一道圣诞问题即可获得一次选帽机会。',
    regularRule: '各队轮流选择一顶未揭开的圣诞帽。',
    findRule: '拐杖糖：+1。炸弹：−1。空帽子：不变。忍者：从糖果最多的队伍偷走 1 根。',
    winRule: `最先找到 ${formatNumber(WINNING_SCORE, 'zh')} 根拐杖糖的队伍获胜。`,
    keepPlaying: `${formatNumber(HAT_COUNT, 'zh')} 顶帽子中有 ${formatNumber(HIDDEN_CANE_COUNT, 'zh')} 根拐杖糖、${formatNumber(HIDDEN_BOMB_COUNT, 'zh')} 个炸弹、${formatNumber(HIDDEN_EMPTY_COUNT, 'zh')} 顶空帽子和 ${formatNumber(HIDDEN_STEAL_COUNT, 'zh')} 个忍者偷糖。`,
    allFound: '本轮结束！',
    winnerTitle: (team) => `${team}赢得了寻宝游戏！`,
    winnerCopy: (count) => `你的队伍找到了 ${formatNumber(count, 'zh')} 根拐杖糖并赢得本轮。`,
    playAgain: '再玩一次',
    teamName: (number) => `第 ${formatNumber(number, 'zh')} 队名称`,
  },
};

function shuffle(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

function createQuestionDeck() {
  return shuffle(QUESTIONS.map((question, index) => ({
    ...question,
    translations: {
      th: QUESTION_TRANSLATIONS.th[index],
      zh: QUESTION_TRANSLATIONS.zh[index],
    },
  }))).map((question) => {
    const answers = shuffle(question.answers.map((answer, index) => ({
      answer,
      th: question.translations.th.answers[index],
      zh: question.translations.zh.answers[index],
      correct: index === question.correct,
    })));
    return {
      ...question,
      answers: answers.map(({ answer, th, zh }) => ({ en: answer, th, zh })),
      correct: answers.findIndex(({ correct }) => correct),
    };
  });
}

function SantaHat({ revealed, prize, hatId }) {
  if (revealed && prize === 'cane') {
    return <CandyCaneIcon className="sht-candy-cane" hatId={hatId} />;
  }

  if (revealed && prize === 'bomb') {
    return <span className="sht-hat-prize sht-bomb-prize" aria-hidden="true">💣</span>;
  }

  if (revealed && prize === 'steal') {
    return <span className="sht-hat-prize sht-steal-prize" aria-hidden="true">🥷</span>;
  }

  if (revealed) {
    return <span className="sht-empty-hat" aria-hidden="true">✦</span>;
  }

  const hatSprite = `/assets/games/santa-hidden-treasure/santa-hat-${(hatId % 3) + 1}.webp?v=2`;
  return (
    <img className="sht-hat-art" src={hatSprite} alt="" draggable="false" />
  );
}

function CandyCaneIcon({ className = '', hatId = 0 }) {
  const caneSprite = `/assets/games/santa-hidden-treasure/candy-cane-${(hatId % 2) + 1}.webp`;
  return (
    <img className={className} src={caneSprite} alt="" draggable="false" />
  );
}

export default function SantasHiddenTreasure({ onComplete, language = 'en', startAtMenu = false }) {
  const [screen, setScreen] = useState(startAtMenu ? 'welcome' : 'splash');
  const [playMode, setPlayMode] = useState('esl');
  const [teamNames, setTeamNames] = useState(TEAM_DEFAULTS);
  const [teams, setTeams] = useState(TEAM_DEFAULTS.map((name) => ({ name, score: 0 })));
  const [board, setBoard] = useState([]);
  const [activeTeam, setActiveTeam] = useState(0);
  const [questionDeck, setQuestionDeck] = useState([]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [phase, setPhase] = useState('question');
  const [feedback, setFeedback] = useState('');
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [activePanel, setActivePanel] = useState('questions');
  const [seenInstructionModes, setSeenInstructionModes] = useState([]);
  const [howToPlayOpen, setHowToPlayOpen] = useState(false);
  const [startAfterInstructions, setStartAfterInstructions] = useState(false);
  const [winner, setWinner] = useState(null);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [answeredQuestions, setAnsweredQuestions] = useState(0);
  const timerRef = useRef(null);
  const completionSentRef = useRef(false);
  const previousLanguageRef = useRef(language);

  const currentQuestion = questionDeck[questionIndex];
  const copy = COPY[language];
  const leadingScore = Math.max(...teams.map((team) => team.score));

  function getTeamName(team, index) {
    if (!team) return '';
    const defaultNames = Object.values(COPY).map((locale) => locale.team(index + 1));
    return defaultNames.includes(team.name) ? copy.team(index + 1) : team.name;
  }

  function getAnswerText(answer) {
    return answer?.[language] ?? answer?.en ?? '';
  }

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  useEffect(() => {
    const handleNewGame = () => {
      window.clearTimeout(timerRef.current);
      setScreen('splash');
    };
    const handleMainMenu = () => {
      window.clearTimeout(timerRef.current);
      setWinner(null);
      setScreen('welcome');
    };
    window.addEventListener('santa-hidden-treasure:new-game', handleNewGame);
    window.addEventListener('santa-hidden-treasure:main-menu', handleMainMenu);
    return () => {
      window.removeEventListener('santa-hidden-treasure:new-game', handleNewGame);
      window.removeEventListener('santa-hidden-treasure:main-menu', handleMainMenu);
    };
  }, []);

  useEffect(() => {
    if (previousLanguageRef.current === language) return;
    previousLanguageRef.current = language;
    if (screen !== 'game') return;

    const nextCopy = COPY[language];
    const localizeTeamName = (teamIndex) => {
      const team = teams[teamIndex];
      if (!team) return '';
      return Object.values(COPY).some((locale) => locale.team(teamIndex + 1) === team.name)
        ? nextCopy.team(teamIndex + 1)
        : team.name;
    };

    if (phase === 'question') {
      setFeedback(nextCopy.answerHint);
    } else if (phase === 'pick') {
      const currentTeam = localizeTeamName(activeTeam);
      setFeedback(playMode === 'esl' ? nextCopy.pickHint : nextCopy.chooseTurn(currentTeam));
    } else if (phase === 'waiting') {
      setFeedback(nextCopy.passingHint);
    } else if (phase === 'answer-wrong') {
      const question = questionDeck[questionIndex];
      const answer = question?.answers[question.correct];
      setFeedback(nextCopy.wrong(answer?.[language] ?? answer?.en ?? ''));
    } else if (phase === 'answer-correct') {
      setFeedback(nextCopy.correctPick);
    } else if (phase === 'won' && winner !== null) {
      setFeedback(nextCopy.foundWinningCane(localizeTeamName(winner)));
    }
  }, [activeTeam, language, phase, playMode, questionDeck, questionIndex, screen, teams, winner]);

  useEffect(() => {
    if (winner === null || completionSentRef.current) return;
    completionSentRef.current = true;
    const accuracy = answeredQuestions > 0 ? Math.round((correctAnswers / answeredQuestions) * 100) : 0;
    onComplete?.(teams[winner]?.score ?? WINNING_SCORE, accuracy);
  }, [answeredQuestions, correctAnswers, onComplete, teams, winner]);

  function startGame() {
    if (!seenInstructionModes.includes(playMode)) {
      setStartAfterInstructions(true);
      setHowToPlayOpen(true);
      return;
    }
    startGameNow();
  }

  function continueFromHowToPlay() {
    setSeenInstructionModes((modes) => modes.includes(playMode) ? modes : [...modes, playMode]);
    setHowToPlayOpen(false);
    if (startAfterInstructions) startGameNow();
    setStartAfterInstructions(false);
  }

  function startGameNow() {
    window.clearTimeout(timerRef.current);
    const names = teamNames.map((name, index) => {
      const trimmed = name.trim();
      const knownDefault = Object.values(COPY).some((locale) => locale.team(index + 1) === trimmed);
      return !trimmed || knownDefault ? copy.team(index + 1) : trimmed;
    });
    const deck = createQuestionDeck();
    setTeamNames(names);
    setTeams(names.map((name) => ({ name, score: 0 })));
    setBoard(createHatBoard());
    setActiveTeam(0);
    setQuestionDeck(deck);
    setQuestionIndex(0);
    setPhase(playMode === 'esl' ? 'question' : 'pick');
    setFeedback(playMode === 'esl' ? copy.answerHint : copy.pickTurn(copy.team(1)));
    setSelectedAnswer(null);
    setWinner(null);
    setCorrectAnswers(0);
    setAnsweredQuestions(0);
    setActivePanel(playMode === 'esl' ? 'questions' : null);
    completionSentRef.current = false;
    setScreen('game');
  }

  function advanceTurn() {
    const nextTeam = (activeTeam + 1) % teams.length;
    const nextQuestion = questionIndex + 1;
    setActiveTeam(nextTeam);
    if (nextQuestion >= questionDeck.length) {
      setQuestionDeck(createQuestionDeck());
      setQuestionIndex(0);
    } else {
      setQuestionIndex(nextQuestion);
    }
    setSelectedAnswer(null);
    setPhase(playMode === 'esl' ? 'question' : 'pick');
    const nextTeamName = getTeamName(teams[nextTeam], nextTeam);
    setFeedback(playMode === 'esl' ? copy.nextTurn(nextTeamName) : copy.chooseTurn(nextTeamName));
    setActivePanel(playMode === 'esl' ? 'questions' : null);
  }

  function continueToPick() {
    if (phase !== 'answer-correct') return;
    setPhase('pick');
    setActivePanel(null);
  }

  function chooseAnswer(answerIndex) {
    if (playMode !== 'esl' || phase !== 'question' || selectedAnswer !== null || !currentQuestion) return;
    const isCorrect = answerIndex === currentQuestion.correct;
    setSelectedAnswer(answerIndex);
    setAnsweredQuestions((count) => count + 1);
    if (isCorrect) {
      setCorrectAnswers((count) => count + 1);
      setPhase('answer-correct');
      setFeedback(copy.correctPick);
      setActivePanel('questions');
      return;
    }

    setPhase('answer-wrong');
    setFeedback(copy.wrong(getAnswerText(currentQuestion.answers[currentQuestion.correct])));
    setActivePanel('questions');
  }

  function revealHat(hat) {
    if (phase !== 'pick' || hat.revealed || winner !== null) return;
    const result = resolveHatPick(teams, activeTeam, hat.prize);
    const currentTeamName = getTeamName(teams[activeTeam], activeTeam);
    const nextMessage = hat.prize === 'cane'
      ? copy.foundCane(currentTeamName)
      : hat.prize === 'bomb'
        ? copy.foundBomb(currentTeamName, teams[activeTeam].score > 0)
        : hat.prize === 'steal'
          ? result.stolenFrom === null
            ? copy.nothingToSteal
            : copy.stoleCane(currentTeamName, getTeamName(teams[result.stolenFrom], result.stolenFrom))
          : copy.noCane;
    setBoard((current) => current.map((item) => item.id === hat.id ? { ...item, revealed: true } : item));
    setTeams(result.teams);
    setSelectedAnswer(null);

    if (result.winner !== null) {
      setWinner(result.winner);
      setPhase('won');
      setFeedback(copy.foundWinningCane(currentTeamName));
      return;
    }

    setPhase('waiting');
    setFeedback(nextMessage);
    timerRef.current = window.setTimeout(advanceTurn, 1450);
  }

  function editName(index, value) {
    setTeamNames((current) => current.map((name, teamIndex) => teamIndex === index ? value : name));
  }

  return (
    <main className={`sht-root${screen === 'splash' ? ' sht-root-splash' : ''}`} data-play-mode={playMode}>
      <div className="sht-sky-art" aria-hidden="true">
        <img className="sht-tree sht-tree-left" src="/assets/games/santa-hidden-treasure/snowy-pine-medium.webp" alt="" />
        <img className="sht-tree sht-tree-right" src="/assets/games/santa-hidden-treasure/snowy-pine-small.webp" alt="" />
        <img className="sht-snowflake sht-flake-one" src="/assets/games/santa-hidden-treasure/winter-sparkles-blue.webp" alt="" />
        <img className="sht-snowflake sht-flake-two" src="/assets/games/santa-hidden-treasure/winter-sparkles.webp" alt="" />
        <img className="sht-snow-drift" src="/assets/games/santa-hidden-treasure/snow-drift.webp" alt="" />
        <img className="sht-holly" src="/assets/games/santa-hidden-treasure/snowy-holly.webp" alt="" />
      </div>

      {screen === 'splash' ? (
        <section className="sht-splash" aria-label={copy.title}>
          <picture className="sht-splash-art">
            <source media="(orientation: portrait)" srcSet="/assets/games/santa-hidden-treasure/splash-portrait.webp" />
            <Image src="/assets/games/santa-hidden-treasure/splash-landscape.webp" alt="" fill priority sizes="100vw" unoptimized />
          </picture>
          <button
            className="sht-splash-play"
            type="button"
            aria-label={copy.play}
            onClick={() => setScreen('welcome')}
          />
        </section>
      ) : screen === 'welcome' ? (
        <section className="sht-welcome sht-glass-panel" aria-labelledby="sht-title">
          <div className="sht-eyebrow">{copy.welcomeEyebrow}</div>
          <h1 id="sht-title">{copy.title}</h1>
          <p className="sht-welcome-copy">
            {copy.welcomeCopy}
          </p>
          <div className="sht-welcome-hats" aria-hidden="true">
            <img src="/assets/games/santa-hidden-treasure/santa-hat-1.webp?v=2" alt="" />
            <img src="/assets/games/santa-hidden-treasure/candy-cane-1.webp" alt="" />
            <img src="/assets/games/santa-hidden-treasure/santa-hat-3.webp?v=2" alt="" />
          </div>
          <div className="sht-mode-picker" role="group" aria-label={copy.chooseMode}>
            <button type="button" className={`sht-mode-card${playMode === 'esl' ? ' is-selected' : ''}`} aria-pressed={playMode === 'esl'} onClick={() => setPlayMode('esl')}>
              <strong>{copy.eslMode}</strong><span>{copy.eslDescription}</span>
            </button>
            <button type="button" className={`sht-mode-card${playMode === 'regular' ? ' is-selected' : ''}`} aria-pressed={playMode === 'regular'} onClick={() => setPlayMode('regular')}>
              <strong>{copy.regularMode}</strong><span>{copy.regularDescription}</span>
            </button>
          </div>
          <div className="sht-team-setup">
            {teamNames.map((name, index) => (
              <label className="sht-name-field" key={index} style={{ '--team-color': TEAM_COLORS[index] }}>
                <span>{copy.team(index + 1)}</span>
                <input
                  value={Object.values(COPY).some((locale) => locale.team(index + 1) === name) ? copy.team(index + 1) : name}
                  maxLength={18}
                  aria-label={copy.teamName(index + 1)}
                  onChange={(event) => editName(index, event.target.value)}
                />
              </label>
            ))}
          </div>
          <button className="sht-start-button" type="button" onClick={startGame}>{copy.start} <span aria-hidden="true">→</span></button>
          <button
            className="sht-how-to-play-button"
            type="button"
            onClick={() => {
              setStartAfterInstructions(false);
              setHowToPlayOpen(true);
            }}
          >
            {copy.howToPlay}
          </button>
        </section>
      ) : (
        <>
        {screen === 'game' && (
          <div className="sht-snowfall" aria-hidden="true">
            {Array.from({ length: 14 }, (_, index) => (
              <img
                key={index}
                src="/assets/games/santa-run/santa-run-snowflake.webp"
                alt=""
                style={{
                  left: `${(index * 37 + 8) % 100}%`,
                  animationDelay: `${-((index * 1.7) % 12)}s`,
                  animationDuration: `${10 + (index % 5) * 2}s`,
                }}
              />
            ))}
          </div>
        )}
        <div className="sht-game-layout">
          <section className="sht-scoreboard" aria-label={copy.scores}>
            {teams.map((team, index) => (
              <article
                className={`sht-team-card${activeTeam === index && winner === null ? ' is-active' : ''}`}
                key={`${team.name}-${index}`}
                style={{ '--team-color': TEAM_COLORS[index] }}
                aria-current={activeTeam === index && winner === null ? 'step' : undefined}
              >
                <div className="sht-team-title">{copy.team(index + 1)}</div>
                {getTeamName(team, index) !== copy.team(index + 1) && (
                  <div className="sht-team-name">{getTeamName(team, index)}</div>
                )}
                <div className="sht-team-score"><CandyCaneIcon className="sht-score-cane" /> {copy.number(team.score)}</div>
                <div className="sht-team-goal">{copy.canes}</div>
              </article>
            ))}
          </section>

          <section className="sht-hunt-status" aria-live="polite">
            <div className="sht-current-turn">
              {winner === null ? <><span className="sht-turn-dot" style={{ '--team-color': TEAM_COLORS[activeTeam] }} />{copy.turn(getTeamName(teams[activeTeam], activeTeam))}</> : copy.wins(getTeamName(teams[winner], winner))}
            </div>
            <div className="sht-cane-progress">
              <span>{copy.teamProgress(leadingScore, WINNING_SCORE)}</span>
              <div className="sht-progress-track" role="progressbar" aria-valuemin="0" aria-valuemax={WINNING_SCORE} aria-valuenow={leadingScore}>
                <span style={{ width: `${(leadingScore / WINNING_SCORE) * 100}%` }} />
              </div>
            </div>
          </section>

          <section className="sht-hat-field" aria-label={playMode === 'esl' ? copy.pickAfterAnswer : copy.pickTurn(copy.team(1))}>
            {board.map((hat, index) => (
              <button
                className={`sht-hat-button${hat.revealed ? ' is-revealed' : ''}${phase === 'pick' && !hat.revealed ? ' can-pick' : ''}`}
                type="button"
                key={hat.id}
                onClick={() => revealHat(hat)}
                disabled={hat.revealed || phase !== 'pick' || winner !== null}
                aria-label={hat.revealed ? copy.revealed(index + 1, hat.prize) : copy.chooseHat(index + 1)}
              >
                <SantaHat revealed={hat.revealed} prize={hat.prize} hatId={hat.id} />
                <span className="sht-hat-number" aria-hidden="true">{index + 1}</span>
              </button>
            ))}
          </section>

          <p className="sht-feedback" aria-live="polite">{feedback}</p>

          <div className="sht-tab-buttons" aria-label={copy.howToPlay}>
            {playMode === 'esl' && <button type="button" className={activePanel === 'questions' ? 'is-selected' : ''} onClick={() => setActivePanel(activePanel === 'questions' ? null : 'questions')}>{copy.questionTab}</button>}
            <button type="button" className={activePanel === 'rules' ? 'is-selected' : ''} onClick={() => setActivePanel(activePanel === 'rules' ? null : 'rules')}>{copy.howToPlay}</button>
          </div>

          {activePanel && (
            <aside className="sht-side-panel sht-glass-panel" aria-label={activePanel === 'questions' ? copy.questionPanel : copy.rulesPanel}>
              <button className="sht-panel-close" type="button" aria-label={copy.close} onClick={() => setActivePanel(null)}>×</button>
              {activePanel === 'questions' ? (
                <>
                  <div className="sht-panel-kicker">{copy.yourTurn(getTeamName(teams[activeTeam], activeTeam))}</div>
                  <h2>{copy.answerForPick}</h2>
                  {currentQuestion && (
                    <p className="sht-question-text">
                      <span>{currentQuestion.prompt}</span>
                      {language !== 'en' && (
                        <span className="sht-secondary-translation" lang={language}>
                          {currentQuestion.translations[language]?.prompt ?? currentQuestion.prompt}
                        </span>
                      )}
                    </p>
                  )}
                  <div className="sht-answer-list">
                    {currentQuestion?.answers.map((answer, index) => (
                      <button
                        key={`${questionIndex}-${index}`}
                        type="button"
                        className={`sht-answer-button${selectedAnswer === index ? (index === currentQuestion.correct ? ' is-correct' : ' is-wrong') : ['waiting', 'answer-wrong'].includes(phase) && index === currentQuestion.correct ? ' is-correct' : ''}`}
                        onClick={() => chooseAnswer(index)}
                        disabled={phase !== 'question'}
                      >
                        <span className="sht-answer-letter">{String.fromCharCode(65 + index)}</span>
                        <span className="sht-answer-text">
                          <span>{answer.en}</span>
                          {language !== 'en' && (
                            <span className="sht-secondary-translation" lang={language}>
                              {getAnswerText(answer)}
                            </span>
                          )}
                        </span>
                      </button>
                    ))}
                  </div>
                  {phase === 'answer-correct' && (
                    <button className="sht-answer-continue" type="button" onClick={continueToPick}>
                      {copy.chooseHatReady}
                    </button>
                  )}
                  {phase === 'answer-wrong' && (
                    <button className="sht-answer-continue" type="button" onClick={advanceTurn}>
                      {copy.continue}
                    </button>
                  )}
                  {!['answer-wrong', 'answer-correct'].includes(phase) && (
                    <p className="sht-panel-hint">{phase === 'pick' ? copy.pickHint : phase === 'waiting' ? copy.passingHint : copy.answerHint}</p>
                  )}
                </>
              ) : (
                <>
                  <div className="sht-panel-kicker">{copy.howToPlay}</div>
                  <h2>{copy.goal}</h2>
                  <ol className="sht-rules-list">
                    {playMode === 'esl' ? <li>{copy.eslRule}</li> : <li>{copy.regularRule}</li>}
                    <li>{copy.findRule}</li>
                    <li>{copy.winRule}</li>
                  </ol>
                  <p className="sht-panel-hint">{copy.keepPlaying}</p>
                </>
              )}
            </aside>
          )}

          {winner !== null && (
            <div className="sht-winner-backdrop">
              <section className="sht-winner-card sht-glass-panel" role="dialog" aria-modal="true" aria-labelledby="sht-winner-title">
                <div className="sht-win-canes" aria-hidden="true">
                  <img src="/assets/games/santa-hidden-treasure/candy-cane-1.webp" alt="" />
                  <img src="/assets/games/santa-hidden-treasure/winter-sparkles.webp" alt="" />
                  <img src="/assets/games/santa-hidden-treasure/candy-cane-2.webp" alt="" />
                </div>
                <div className="sht-eyebrow">{copy.allFound}</div>
                <h2 id="sht-winner-title">{copy.winnerTitle(getTeamName(teams[winner], winner))}</h2>
                <p>{copy.winnerCopy(WINNING_SCORE)}</p>
                <button className="sht-start-button" type="button" onClick={startGame}>{copy.playAgain} <span aria-hidden="true">↻</span></button>
              </section>
            </div>
          )}
        </div>
        </>
      )}
      {howToPlayOpen && (
        <div className="sht-how-to-play-backdrop">
          <section className="sht-how-to-play-card sht-glass-panel" role="dialog" aria-modal="true" aria-labelledby="sht-how-to-play-title">
            <button
              className="sht-panel-close"
              type="button"
              aria-label={copy.close}
              onClick={() => {
                setHowToPlayOpen(false);
                setStartAfterInstructions(false);
              }}
            >
              ×
            </button>
            <h2 id="sht-how-to-play-title">{copy.howToPlay}</h2>
            <p className="sht-how-to-play-goal">{copy.goal}</p>
            <ol className="sht-rules-list">
              {playMode === 'esl' ? <li>{copy.eslRule}</li> : <li>{copy.regularRule}</li>}
              <li>{copy.findRule}</li>
              <li>{copy.winRule}</li>
            </ol>
            <p className="sht-panel-hint">{copy.keepPlaying}</p>
            <button className="sht-start-button" type="button" onClick={continueFromHowToPlay}>
              {startAfterInstructions ? copy.start : copy.close}
            </button>
          </section>
        </div>
      )}
    </main>
  );
}
