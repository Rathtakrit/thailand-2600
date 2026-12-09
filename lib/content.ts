export type Lang = "en" | "th";
export type CritKey = "impact" | "feasible" | "equity" | "sustain" | "evidence" | "hope";

/** [key, English, Thai] */
export const CATS: [string, string, string][] = [
  ["edu", "Education", "การศึกษา"],
  ["health", "Health", "สุขภาพ"],
  ["env", "Environment", "สิ่งแวดล้อม"],
  ["econ", "Economy and work", "เศรษฐกิจและงาน"],
  ["city", "Cities and transport", "เมืองและการเดินทาง"],
  ["gov", "Government", "รัฐและความโปร่งใส"],
  ["farm", "Farming", "เกษตร"],
  ["society", "Society and ageing", "สังคมและผู้สูงวัย"],
];

export const REGIONS: [string, string, string][] = [
  ["all", "Nationwide", "ทั่วประเทศ"],
  ["north", "North", "ภาคเหนือ"],
  ["isan", "Isan", "ภาคอีสาน"],
  ["central", "Central", "ภาคกลาง"],
  ["bkk", "Bangkok", "กรุงเทพฯ"],
  ["east", "East", "ภาคตะวันออก"],
  ["west", "West", "ภาคตะวันตก"],
  ["south", "South", "ภาคใต้"],
];

/** Stylised dot map of Thailand; each letter is one dot in a region. */
export const MAP = [
  "...N..........", "..NNN.........", ".NNNNN........", ".NNNNNN..I....", ".NNNNNN.III...", "..NNNNNIIIII..",
  "..NNNNIIIIIII.", "..WNNCIIIIIII.", "..WCCCIIIIIII.", "..WCCCCIIIII..", "..WWCCCEE.....", "..WWCBCEE.....",
  "..WW..EEE.....", "..WW...EE.....", "..WS..........", "..SS..........", "..SS..........", ".SS...........",
  ".SS...........", ".SSS..........", "SSSS..........", "S.SSS.........", "..SSSS........", "...SSS........", "....SS........",
];
export const RKEY: Record<string, string> = { N: "north", I: "isan", C: "central", B: "bkk", E: "east", W: "west", S: "south" };

export const CRITERIA: { k: CritKey; en: string; th: string; den: string; dth: string }[] = [
  { k: "impact", en: "Impact", th: "ผลกระทบ", den: "How much better does life get, and for how many people?", dth: "ชีวิตดีขึ้นแค่ไหน และดีขึ้นกับคนจำนวนเท่าใด" },
  { k: "feasible", en: "Feasibility", th: "ความเป็นไปได้", den: "Is there a believable path from today to 2600, with budget, technology and institutions Thailand has or could build?", dth: "มีเส้นทางที่เชื่อได้จากวันนี้ถึงปี 2600 หรือไม่ ด้วยงบประมาณ เทคโนโลยี และกลไกรัฐที่ไทยมีหรือสร้างได้" },
  { k: "equity", en: "Fairness", th: "ความเป็นธรรม", den: "Does it reach people outside Bangkok, people with low incomes, the old and the left out?", dth: "เข้าถึงคนต่างจังหวัด คนรายได้น้อย ผู้สูงอายุ และคนที่ถูกมองข้ามหรือไม่" },
  { k: "sustain", en: "Sustainability", th: "ความยั่งยืน", den: "Will it still work in 30 years, for the land, the water and the public budget?", dth: "อีก 30 ปียังไปต่อได้ไหม ทั้งต่อดิน น้ำ อากาศ และการคลังของประเทศ" },
  { k: "evidence", en: "Evidence", th: "หลักฐาน", den: "Is it backed by data, a pilot, or a place where it has already worked?", dth: "มีข้อมูล โครงการนำร่อง หรือพื้นที่ที่เคยทำสำเร็จรองรับหรือไม่" },
  { k: "hope", en: "Imagination", th: "จินตนาการ", den: "Does it widen what people believe Thailand can become?", dth: "ทำให้คนเชื่อว่าประเทศไทยเป็นได้มากกว่าที่เป็นอยู่หรือไม่" },
];

export const label = (list: [string, string, string][], key: string, lang: Lang) => {
  const row = list.find((r) => r[0] === key);
  return row ? (lang === "th" ? row[2] : row[1]) : key;
};

const en = {
  sortLabel: "Sort", sectionsLabel: "Sections",
  switchLang: "ไทย", accountMenu: "Account",
  tabHome: "Home", tabProblems: "Problems", browse: "Browse problems", propose: "Name a problem", signIn: "Sign in", signOut: "Sign out",
  h1: "What should Thailand be like in 2600?",
  lede: "Name a problem you see. Pitch a way to fix it. Every pitch is judged in the open on six criteria, first by an AI judge, then by people.",
  quote: "“Thailand 2600 encourages everyone to propose the solution they believe would solve the problem by 2600.”",
  stYears: "years until B.E. 2600", stProblems: "problems named", stPitches: "solutions pitched",
  listAll: "Problems people see", listIn: "Problems in", allCats: "All topics", listAnyRegion: "All",
  loadingProblems: "Loading problems…", loadingProblem: "Loading problem…",
  sortNew: "Newest", sortSeen: "Most people see it", sortSol: "Most solutions",
  emptyF: "Nothing here matches this filter.", noProblems: "No one has named a problem yet.", clear: "Show everything",
  mSol: "solutions", mSolOne: "solution", mSeen: "see it too", mSeenN: "{n} see it too", mSeenOne: "1 sees it too",
  topPitchesTitle: "Top pitches right now", topPitchesAll: "See all",
  howTitle: "How judging works", howStep: "Step {n}", s1t: "Name a problem", s2t: "Pitch a solution", s3t: "Face the judge",
  critTitle: "Six criteria · tap one",
  seeToo: "I see this too", pitchBtn: "Pitch a solution", pitchSignIn: "You’ll be asked to sign in first.",
  solsT: "Solutions", solsTop: "Top", solsNew: "New", noSols: "No pitches yet", firstPitch: "Yours would be the first.",
  loadingSolutions: "Loading solutions…",
  by: "by", someone: "Someone", example: "Example", remove: "Remove",
  dpTitle: "Name a problem", dpName: "The problem, in one line", dpBody: "What is wrong?", dpBodyHint: "Where does it happen, and who does it affect?", fCat: "Topic", fRegion: "Where", dpSubmit: "Post the problem",
  dsSteps: "Steps", dsIdea: "Idea", dsShow: "Show it", dsSend: "Send", dsOptional: "optional",
  dsName: "Your solution in one line", dsTitlePh: "Teachers who stay five years get a house", dsBody: "The plan", dsBodyPh: "Write freely, or add a heading above.",
  dsWhat: "What you would do", dsWho: "Who pays", dsWhy: "Why it would work", dsSubmit: "Send to the judge", dsJudge: "The AI judge scores it first.",
  like: "Like", comments: "Comments", cPh: "Add a comment", cSend: "Comment",
  commentSignIn: "Sign in to comment",
  siTitle: "Your ticket to 2600", siLede: "One tap. No new password.",
  siPrivacyShort: "We keep your name and picture. Your posts are public.", siPrivacyHead: "What we keep",
  siPrivacy: "Your display name and profile picture from LINE or Google, and what you post here: problems, solutions, pictures, 3D models, comments, likes and scores. Your posts are public. Feedback you send from the About page is read only by the two people who make this site. Solutions are sent to an AI service to be scored and translated. We never see your password, and we do not sell or share your details. To have your account and posts removed, ask the person who invited you.",
  siLine: "Continue with LINE", siGoogle: "Continue with Google", siNotSet: "not set up yet",
  siTicket: { title: "BOARDING PASS", from: "FROM", to: "TO", passenger: "PASSENGER", you: "You", seat: "SEAT", any: "Any", yearsLeft: "YEARS LEFT" },
  siDev: "Local test account", siDevHint: "Only on this computer, for testing. It does not exist on the public site.", siDevName: "Display name", siDevGo: "Enter",
  outOf: "/ 60", notJudged: "Not judged yet", judging: "The AI judge is reading…", judgeFailed: "The AI judge could not finish.", judgeRefused: "The AI judge declined to score this pitch as written.", judgeOff: "The AI judge is not switched on yet.",
  askAi: "Ask the AI judge", adjust: "Rate it", whyScores: "Why these scores?", adjusted: "Change my scores", saveScores: "Save my scores",
  drHint: "Score each criterion from 0 to 10. Your scores count as one vote; the AI judge counts as three.",
  aiOnly: "AI judge only", aiPlus: "AI judge + people:", peopleOnly: "People only, no AI verdict:",
  objection: "Strongest objection", improve: "What would raise the score", vision: "A day in 2600 if this works", ai: "AI",
  trTo: "Translate to English", showOrig: "Show original", showTr: "Show translation", limitHit: "You have reached today's limit for this. Try again tomorrow.",
  picHint: "PNG, JPEG or WebP", picChoose: "Add a picture", picChange: "Change picture", picRemove: "Remove picture",
  picUploading: "Uploading…", picErrType: "That file is not a picture we can read. Use a PNG, JPEG or WebP.", picErrBig: "That picture is too big even after shrinking. Try another one.", picErrLimit: "You have uploaded the most files allowed for today. Try again tomorrow.", picErrFail: "The picture did not upload. Check your connection and try again.", picAlt: "Picture for the solution:",
  drawBtn: "Draw it", drawTile: "Sketch on screen", drawLoading: "Opening the drawing pad…", drawOn: "Draw on this picture", drawHint: "Draw with your finger or mouse. Press \"Use this drawing\" when you are done.", drawUndo: "Undo", drawClear: "Clear", drawDone: "Use this drawing", drawCancel: "Cancel", drawColour: "Colour", drawShade: "Dark to light", drawSize: "Line thickness",
  modelHint: ".glb up to 10 MB", modelChoose: "Add a 3D model", modelChange: "Choose another model", modelRemove: "Remove model",
  modelErrType: "That file is not a .glb 3D model. Export your model as .glb and try again.", modelErrBig: "That model is over 10 MB. Export a smaller or simpler one.", modelRotate: "Drag to turn it. Pinch or scroll to zoom.", modelLoading: "Loading the 3D model…", modelAlt: "3D model for the solution:",
  tabVisuals: "Solutions", visHead: "Solutions", visLede: "Pitches with drawings, pictures or 3D models.", visEmpty: "No pitches with visuals yet.", visPitch: "Find a problem to solve",
  forProblem: "For", likesWord: "likes",
  roomAlt: "A Thai living room today. The TV shows a lively Thailand in the year 2600: green towers, a sky train, air taxis and kites.", introHook: "It is {year} in this room. On the screen, it is already 2600.", tvLabel: "Go to the Thailand 2600 overview",
  mapHint: "Drag to turn the map. Tap a province to see its name.", mapShow: "Show problems in", mapAria: "A 3D map of Thailand's 77 provinces. Use the list of regions beside it to filter.",
  report: "Report the picture or model", reported: "Reported. A moderator will look at it.",
  modFeedback: "Feedback", modFeedbackEmpty: "No feedback yet.",
  modTab: "Moderate", modHead: "Reported pictures and models", modLede: "Pictures and 3D models that people have reported. Remove what should not be on the site, or keep it and clear the reports.", modEmpty: "Nothing has been reported.",
  modRemovePic: "Remove picture", modRemoveModel: "Remove 3D model", modKeep: "Keep it", modReports: "reports", modReport: "report", modNot: "This page is for moderators.", modYourId: "Your account id is", modHow: "To moderate, add it to MODERATOR_IDS in the settings file (.env.local) and restart the site.",
  notFound: "This problem is no longer here.",
};

const th: typeof en = {
  sortLabel: "เรียงตาม", sectionsLabel: "ส่วนต่าง ๆ ของเว็บไซต์",
  switchLang: "EN", accountMenu: "บัญชีของฉัน",
  tabHome: "หน้าแรก", tabProblems: "ปัญหา", browse: "ดูปัญหาทั้งหมด", propose: "เสนอปัญหา", signIn: "เข้าสู่ระบบ", signOut: "ออกจากระบบ",
  h1: "ประเทศไทยปี 2600 ควรเป็นอย่างไร",
  lede: "เห็นปัญหาอะไร บอกได้เลย ใครมีทางแก้ เสนอได้ทันที ทุกข้อเสนอถูกตัดสินอย่างเปิดเผยด้วยเกณฑ์ 6 ข้อ เริ่มจากกรรมการ AI แล้วให้ทุกคนช่วยปรับคะแนน",
  quote: "“Thailand 2600 ชวนทุกคนเสนอทางแก้ที่ตนเชื่อว่าจะแก้ปัญหานั้นได้ภายในปี 2600”",
  stYears: "ปี ก่อนถึง พ.ศ. 2600", stProblems: "ปัญหาที่ถูกเสนอ", stPitches: "ทางแก้ที่ถูกเสนอ",
  listAll: "ปัญหาที่ผู้คนมองเห็น", listIn: "ปัญหาใน", allCats: "ทุกหัวข้อ", listAnyRegion: "ทั้งหมด",
  loadingProblems: "กำลังโหลดรายการปัญหา…", loadingProblem: "กำลังโหลดปัญหา…",
  sortNew: "ล่าสุด", sortSeen: "คนเห็นด้วยมากที่สุด", sortSol: "มีทางแก้มากที่สุด",
  emptyF: "ไม่มีปัญหาที่ตรงกับตัวกรองนี้", noProblems: "ยังไม่มีใครเสนอปัญหา", clear: "ดูทั้งหมด",
  mSol: "ทางแก้", mSolOne: "ทางแก้", mSeen: "คนเห็นด้วย", mSeenN: "{n} คนก็เห็นปัญหานี้", mSeenOne: "1 คนก็เห็นปัญหานี้",
  topPitchesTitle: "ข้อเสนอที่คะแนนสูงสุดตอนนี้", topPitchesAll: "ดูทั้งหมด",
  howTitle: "ตัดสินกันอย่างไร", howStep: "ขั้นที่ {n}", s1t: "เสนอปัญหา", s2t: "เสนอทางแก้", s3t: "เผชิญหน้ากรรมการ",
  critTitle: "แตะดูเกณฑ์ทั้ง 6 ข้อ",
  seeToo: "ฉันก็เห็นปัญหานี้", pitchBtn: "เสนอทางแก้", pitchSignIn: "ต้องเข้าสู่ระบบก่อนเสนอทางแก้",
  solsT: "ทางแก้", solsTop: "คะแนนสูงสุด", solsNew: "ล่าสุด", noSols: "ยังไม่มีข้อเสนอ", firstPitch: "คุณเสนอทางแก้เป็นคนแรกได้",
  loadingSolutions: "กำลังโหลดทางแก้…",
  by: "โดย", someone: "ผู้ใช้", example: "ตัวอย่าง", remove: "ลบ",
  dpTitle: "เสนอปัญหา", dpName: "ปัญหาในหนึ่งบรรทัด", dpBody: "เกิดปัญหาอะไรขึ้น?", dpBodyHint: "เกิดที่ไหน และใครได้รับผลกระทบ?", fCat: "หัวข้อ", fRegion: "พื้นที่", dpSubmit: "โพสต์ปัญหา",
  dsSteps: "ขั้นตอน", dsIdea: "ไอเดีย", dsShow: "ทำให้เห็นภาพ", dsSend: "ส่ง", dsOptional: "ไม่บังคับ",
  dsName: "ทางแก้ของคุณในหนึ่งบรรทัด", dsTitlePh: "ครูที่อยู่ครบ 5 ปีได้บ้านพัก", dsBody: "แผน", dsBodyPh: "เขียนได้เลย หรือเลือกหัวข้อด้านบน",
  dsWhat: "จะทำอะไร", dsWho: "ใครจ่าย", dsWhy: "ทำไมถึงน่าจะได้ผล", dsSubmit: "ส่งให้กรรมการ", dsJudge: "กรรมการ AI จะให้คะแนนก่อน",
  like: "ถูกใจ", comments: "ความคิดเห็น", cPh: "เขียนความคิดเห็น", cSend: "ส่ง",
  commentSignIn: "เข้าสู่ระบบเพื่อแสดงความคิดเห็น",
  siTitle: "ตั๋วสู่ปี 2600 ของคุณ", siLede: "แตะครั้งเดียว ไม่ต้องตั้งรหัสใหม่",
  siPrivacyShort: "เราเก็บชื่อและรูปของคุณ โพสต์ของคุณเปิดให้ทุกคนเห็น", siPrivacyHead: "สิ่งที่เราเก็บ",
  siPrivacy: "ชื่อที่แสดงและรูปโปรไฟล์จาก LINE หรือ Google และสิ่งที่คุณโพสต์ที่นี่ ได้แก่ ปัญหา ทางแก้ ภาพ โมเดล 3 มิติ ความคิดเห็น ถูกใจ และคะแนน โพสต์ของคุณเปิดให้ทุกคนเห็น ความคิดเห็นที่ส่งจากหน้าเกี่ยวกับเรามีแค่เราสองคนที่ทำเว็บนี้อ่าน ทางแก้จะถูกส่งให้บริการ AI เพื่อให้คะแนนและแปลภาษา เราไม่เห็นรหัสผ่านของคุณ และไม่ขายหรือแบ่งปันข้อมูลของคุณ หากต้องการลบบัญชีและโพสต์ ให้แจ้งผู้ที่เชิญคุณ",
  siLine: "เข้าสู่ระบบด้วย LINE", siGoogle: "เข้าสู่ระบบด้วย Google", siNotSet: "ยังไม่ได้ตั้งค่า",
  siTicket: { title: "บัตรผ่าน", from: "จากปี", to: "ถึงปี", passenger: "ผู้โดยสาร", you: "คุณ", seat: "ที่นั่ง", any: "ไหนก็ได้", yearsLeft: "เหลืออีกกี่ปี" },
  siDev: "บัญชีทดสอบในเครื่อง", siDevHint: "ใช้ได้เฉพาะในคอมพิวเตอร์เครื่องนี้เพื่อทดสอบ ไม่มีบนเว็บไซต์จริง", siDevName: "ชื่อที่แสดง", siDevGo: "เข้าใช้",
  outOf: "/ 60", notJudged: "ยังไม่ได้ตัดสิน", judging: "กรรมการ AI กำลังอ่าน…", judgeFailed: "กรรมการ AI ตัดสินไม่สำเร็จ", judgeRefused: "กรรมการ AI ไม่ให้คะแนนข้อเสนอนี้ตามที่เขียนมา", judgeOff: "ยังไม่ได้เปิดใช้กรรมการ AI",
  askAi: "ให้กรรมการ AI ตัดสิน", adjust: "ให้คะแนน", whyScores: "ทำไมถึงได้คะแนนเท่านี้", adjusted: "แก้คะแนนของฉัน", saveScores: "บันทึกคะแนน",
  drHint: "ให้คะแนนแต่ละเกณฑ์ 0 ถึง 10 คะแนนของคุณนับเป็น 1 เสียง กรรมการ AI นับเป็น 3 เสียง",
  aiOnly: "กรรมการ AI เท่านั้น", aiPlus: "กรรมการ AI + จำนวนคน:", peopleOnly: "เฉพาะคน ยังไม่มีคำตัดสินจาก AI:",
  objection: "ข้อโต้แย้งที่หนักที่สุด", improve: "สิ่งที่จะทำให้คะแนนสูงขึ้น", vision: "หนึ่งวันในปี 2600 ถ้าสิ่งนี้สำเร็จ", ai: "AI",
  trTo: "แปลเป็นภาษาไทย", showOrig: "ดูต้นฉบับ", showTr: "ดูคำแปล", limitHit: "วันนี้คุณใช้ครบจำนวนที่กำหนดแล้ว ลองใหม่พรุ่งนี้",
  picHint: "PNG, JPEG หรือ WebP", picChoose: "เพิ่มภาพ", picChange: "เปลี่ยนภาพ", picRemove: "ลบภาพ",
  picUploading: "กำลังอัปโหลด…", picErrType: "อ่านไฟล์นี้เป็นภาพไม่ได้ ใช้ไฟล์ PNG, JPEG หรือ WebP", picErrBig: "ภาพนี้ใหญ่เกินไปแม้ย่อแล้ว ลองใช้ภาพอื่น", picErrLimit: "วันนี้คุณอัปโหลดครบจำนวนที่กำหนดแล้ว ลองใหม่พรุ่งนี้", picErrFail: "อัปโหลดภาพไม่สำเร็จ ตรวจการเชื่อมต่อแล้วลองอีกครั้ง", picAlt: "ภาพประกอบทางแก้:",
  drawBtn: "วาดเอง", drawTile: "วาดบนหน้าจอ", drawLoading: "กำลังเปิดกระดานวาดรูป…", drawOn: "วาดทับภาพนี้", drawHint: "วาดด้วยนิ้วหรือเมาส์ เสร็จแล้วกด \"ใช้ภาพวาดนี้\"", drawUndo: "ย้อนกลับ", drawClear: "ล้าง", drawDone: "ใช้ภาพวาดนี้", drawCancel: "ยกเลิก", drawColour: "สี", drawShade: "เข้มถึงอ่อน", drawSize: "ความหนาของเส้น",
  modelHint: "ไฟล์ .glb ไม่เกิน 10 MB", modelChoose: "เพิ่มโมเดล 3 มิติ", modelChange: "เลือกโมเดลอื่น", modelRemove: "ลบโมเดล",
  modelErrType: "ไฟล์นี้ไม่ใช่โมเดล 3 มิติแบบ .glb ส่งออกโมเดลเป็น .glb แล้วลองอีกครั้ง", modelErrBig: "โมเดลนี้ใหญ่เกิน 10 MB ส่งออกให้เล็กหรือเรียบง่ายกว่านี้", modelRotate: "ลากเพื่อหมุน ถ่างนิ้วหรือเลื่อนเพื่อซูม", modelLoading: "กำลังโหลดโมเดล 3 มิติ…", modelAlt: "โมเดล 3 มิติของทางแก้:",
  tabVisuals: "ทางแก้", visHead: "ทางแก้", visLede: "ข้อเสนอที่มีภาพวาด ภาพประกอบ หรือโมเดล 3 มิติ", visEmpty: "ยังไม่มีข้อเสนอที่มีภาพหรือโมเดล", visPitch: "เลือกปัญหาเพื่อเสนอทางแก้",
  forProblem: "สำหรับปัญหา", likesWord: "ถูกใจ",
  roomAlt: "ห้องนั่งเล่นไทยในวันนี้ โทรทัศน์กำลังฉายภาพประเทศไทยที่มีชีวิตชีวาในปี 2600 ตึกสีเขียว รถไฟลอยฟ้า แท็กซี่บินได้ และว่าว", introHook: "เวลาพลิกผ่านไปไวกว่าโฆษณาในโทรทัศน์เสียอีก อยากรู้จังว่าในอนาคตปี 2600 จะเป็นอย่างไร", tvLabel: "ไปยังภาพรวมประเทศไทยปี 2600",
  mapHint: "ลากเพื่อหมุนแผนที่ แตะจังหวัดเพื่อดูชื่อ", mapShow: "ดูปัญหาใน", mapAria: "แผนที่ 3 มิติของ 77 จังหวัดในประเทศไทย ใช้รายชื่อภูมิภาคด้านข้างเพื่อกรอง",
  report: "รายงานภาพหรือโมเดล", reported: "รายงานแล้ว ผู้ดูแลจะตรวจสอบ",
  modFeedback: "ความคิดเห็นจากผู้ใช้", modFeedbackEmpty: "ยังไม่มีความคิดเห็น",
  modTab: "ดูแล", modHead: "ภาพและโมเดลที่ถูกรายงาน", modLede: "ภาพและโมเดล 3 มิติที่มีผู้รายงาน ลบสิ่งที่ไม่ควรอยู่บนเว็บไซต์ หรือเก็บไว้แล้วล้างรายงาน", modEmpty: "ยังไม่มีการรายงาน",
  modRemovePic: "ลบภาพ", modRemoveModel: "ลบโมเดล 3 มิติ", modKeep: "เก็บไว้", modReports: "รายงาน", modReport: "รายงาน", modNot: "หน้านี้สำหรับผู้ดูแล", modYourId: "รหัสบัญชีของคุณคือ", modHow: "หากต้องการเป็นผู้ดูแล ให้เพิ่มรหัสนี้ใน MODERATOR_IDS ในไฟล์ตั้งค่า (.env.local) แล้วเริ่มเว็บไซต์ใหม่",
  notFound: "ไม่พบปัญหานี้แล้ว",
};

export type Dict = typeof en;
export const dict = (lang: Lang): Dict => (lang === "th" ? th : en);
