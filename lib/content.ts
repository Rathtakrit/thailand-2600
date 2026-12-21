export type Lang = "en" | "th";
export type CritKey = "impact" | "feasible" | "equity" | "sustain" | "evidence" | "hope";

/** [key, English, Thai] */
export const CATS: [string, string, string][] = [
  ["edu", "Education", "การศึกษา"],
  ["health", "Health", "สุขภาพ"],
  ["env", "Environment", "สิ่งแวดล้อม"],
  ["econ", "Economy and work", "เศรษฐกิจและการทำงาน"],
  ["city", "Cities and transport", "เมืองและการคมนาคม"],
  ["gov", "Government", "รัฐและความโปร่งใส"],
  ["farm", "Farming", "การเกษตร"],
  ["society", "Society and ageing", "สังคมและผู้สูงอายุ"],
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
  { k: "impact", en: "Impact", th: "ผลกระทบ", den: "How much better does life get, and for how many people?", dth: "ข้อเสนอนี้ช่วยให้ชีวิตดีขึ้นแค่ไหน แล้วมีคนได้ประโยชน์กี่คน?" },
  { k: "feasible", en: "Feasibility", th: "ความเป็นไปได้", den: "Is there a believable path from today to 2600, with budget, technology and institutions Thailand has or could build?", dth: "มีแผนที่ทำได้จริงจากวันนี้ถึงปี 2600 ไหม เมื่อดูจากงบ เทคโนโลยี และหน่วยงานที่ไทยมีอยู่หรือพัฒนาขึ้นได้?" },
  { k: "equity", en: "Fairness", th: "ความเป็นธรรม", den: "Does it reach people outside Bangkok, people with low incomes, the old and the left out?", dth: "คนที่อยู่นอกกรุงเทพฯ คนรายได้น้อย ผู้สูงอายุ และคนที่มักถูกมองข้าม จะได้ประโยชน์ด้วยไหม?" },
  { k: "sustain", en: "Sustainability", th: "ความยั่งยืน", den: "Will it still work in 30 years, for the land, the water and the public budget?", dth: "อีก 30 ปี วิธีนี้ยังใช้ได้ไหม โดยไม่ทำให้ดินและน้ำเสียหายหรือใช้งบประมาณรัฐเกินตัว?" },
  { k: "evidence", en: "Evidence", th: "หลักฐาน", den: "Is it backed by data, a pilot, or a place where it has already worked?", dth: "มีข้อมูล โครงการนำร่อง หรือตัวอย่างจากที่อื่นที่ทำแล้วได้ผลไหม?" },
  { k: "hope", en: "Imagination", th: "จินตนาการ", den: "Does it widen what people believe Thailand can become?", dth: "ข้อเสนอนี้ช่วยให้คนมองเห็นความเป็นไปได้ใหม่ ๆ ของประเทศไทยไหม?" },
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
  listAll: "Problems people see", listIn: "Problems in", allCats: "All topics", regions: "Regions", clearRegions: "Clear regions",
  sortNew: "Newest", sortSeen: "Most people see it", sortSol: "Most solutions",
  emptyF: "Nothing here matches this filter.", noProblems: "No one has named a problem yet.", clear: "Show everything",
  mSol: "solutions", mSolOne: "solution", mSeen: "see it too", mSeenN: "{n} see it too", mSeenOne: "1 sees it too",
  topPitchesTitle: "Top pitches right now", topPitchesAll: "See all",
  howTitle: "How judging works", howStep: "Step {n}", s1t: "Name a problem", s2t: "Pitch a solution", s3t: "Face the judge",
  critTitle: "Six criteria · tap one",
  seeToo: "I see this too", pitchBtn: "Pitch a solution", pitchSignIn: "You’ll be asked to sign in first.",
  solsT: "Solutions", solsTop: "Top", solsNew: "New", noSols: "No pitches yet", firstPitch: "Yours would be the first.",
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
  sortLabel: "เรียงตาม", sectionsLabel: "เมนูหลักของเว็บไซต์",
  switchLang: "EN", accountMenu: "บัญชีผู้ใช้",
  tabHome: "หน้าแรก", tabProblems: "ปัญหา", browse: "ดูปัญหาทั้งหมด", propose: "เสนอปัญหา", signIn: "เข้าสู่ระบบ", signOut: "ออกจากระบบ",
  h1: "อยากให้ประเทศไทยในปี 2600 เป็นแบบไหน?",
  lede: "เห็นปัญหาอะไรในไทย? บอกเราได้เลย ถ้ามีไอเดียแก้ ก็เสนอได้ ทุกข้อเสนอได้รับคะแนนอย่างเปิดเผยตามเกณฑ์ 6 ข้อ โดยกรรมการ AI ให้คะแนนก่อน แล้วทุกคนมีส่วนร่วมให้คะแนนได้",
  quote: "“Thailand 2600 ชวนทุกคนเสนอวิธีที่เชื่อว่าจะแก้ปัญหาได้จริงภายใน พ.ศ. 2600”",
  stYears: "ปีกว่าจะถึง พ.ศ. 2600", stProblems: "ปัญหาที่คนเสนอ", stPitches: "ข้อเสนอทางแก้",
  listAll: "ปัญหาที่คนเสนอ", listIn: "ปัญหาใน", allCats: "ทุกหัวข้อ", regions: "ภูมิภาค", clearRegions: "ล้างตัวกรองภูมิภาค",
  sortNew: "ล่าสุด", sortSeen: "คนเห็นว่าเป็นปัญหามากที่สุด", sortSol: "มีทางแก้มากที่สุด",
  emptyF: "ไม่พบปัญหาที่ตรงกับตัวกรองที่เลือก", noProblems: "ยังไม่มีใครเสนอปัญหา", clear: "ดูทั้งหมด",
  mSol: "ทางแก้", mSolOne: "ทางแก้", mSeen: "คนเห็นว่าเป็นปัญหา", mSeenN: "อีก {n} คนเห็นว่าเป็นปัญหา", mSeenOne: "อีก 1 คนเห็นว่าเป็นปัญหา",
  topPitchesTitle: "ข้อเสนอที่ได้คะแนนสูงสุดตอนนี้", topPitchesAll: "ดูทั้งหมด",
  howTitle: "ให้คะแนนกันอย่างไร?", howStep: "ขั้นที่ {n}", s1t: "เสนอปัญหา", s2t: "เสนอทางแก้", s3t: "ส่งให้กรรมการให้คะแนน",
  critTitle: "เกณฑ์ 6 ข้อ · แตะเพื่ออ่าน",
  seeToo: "ฉันก็เห็นว่าเป็นปัญหา", pitchBtn: "เสนอทางแก้", pitchSignIn: "เข้าสู่ระบบก่อน แล้วค่อยเสนอทางแก้ได้เลย",
  solsT: "ทางแก้", solsTop: "คะแนนสูงสุด", solsNew: "ล่าสุด", noSols: "ยังไม่มีข้อเสนอ", firstPitch: "มาเป็นคนแรกที่เสนอทางแก้กัน",
  by: "โดย", someone: "ผู้ใช้", example: "ตัวอย่าง", remove: "ลบ",
  dpTitle: "เสนอปัญหา", dpName: "สรุปปัญหาในหนึ่งบรรทัด", dpBody: "ปัญหาคืออะไร?", dpBodyHint: "ปัญหาเกิดขึ้นที่ไหน และกระทบใครบ้าง?", fCat: "หัวข้อ", fRegion: "พื้นที่", dpSubmit: "โพสต์ปัญหา",
  dsSteps: "ขั้นตอน", dsIdea: "ไอเดีย", dsShow: "เพิ่มภาพประกอบ", dsSend: "ส่ง", dsOptional: "ไม่บังคับ",
  dsName: "สรุปทางแก้ในหนึ่งบรรทัด", dsTitlePh: "ให้บ้านพักกับครูที่ทำงานครบ 5 ปี", dsBody: "แผนแก้ปัญหา", dsBodyPh: "เขียนได้ตามถนัด หรือกดเพิ่มหัวข้อด้านบน",
  dsWhat: "จะลงมือทำอะไร?", dsWho: "ใครออกค่าใช้จ่าย?", dsWhy: "ทำไมวิธีนี้น่าจะได้ผล?", dsSubmit: "ส่งให้กรรมการให้คะแนน", dsJudge: "กรรมการ AI จะให้คะแนนก่อน",
  like: "ถูกใจ", comments: "ความคิดเห็น", cPh: "เขียนความคิดเห็น", cSend: "ส่งความคิดเห็น",
  commentSignIn: "เข้าสู่ระบบเพื่อแสดงความคิดเห็น",
  siTitle: "ตั๋วของคุณสู่ปี 2600", siLede: "แตะครั้งเดียว ไม่ต้องตั้งรหัสผ่านใหม่",
  siPrivacyShort: "เราเก็บชื่อและรูปโปรไฟล์ของคุณ ทุกคนมองเห็นโพสต์ของคุณได้", siPrivacyHead: "เราเก็บข้อมูลอะไรบ้าง?",
  siPrivacy: "เราเก็บชื่อที่แสดงและรูปโปรไฟล์จาก LINE หรือ Google รวมถึงปัญหา ทางแก้ ภาพ โมเดล 3 มิติ ความคิดเห็น การกดถูกใจ และคะแนนที่คุณให้บนเว็บนี้ ทุกคนมองเห็นโพสต์ของคุณได้ ส่วนข้อความที่ส่งจากหน้า “เกี่ยวกับเรา” มีแค่เราสองคนที่ทำเว็บนี้อ่าน เราส่งข้อเสนอทางแก้ให้บริการ AI เพื่อให้คะแนนและแปลภาษา เราไม่เห็นรหัสผ่านของคุณ และไม่ขายหรือแบ่งปันข้อมูลของคุณ หากต้องการลบบัญชีและโพสต์ ให้แจ้งคนที่เชิญคุณ",
  siLine: "เข้าสู่ระบบด้วย LINE", siGoogle: "เข้าสู่ระบบด้วย Google", siNotSet: "ยังไม่ได้ตั้งค่า",
  siTicket: { title: "บัตรผ่านขึ้นเครื่อง", from: "ต้นทาง", to: "ปลายทาง", passenger: "ผู้โดยสาร", you: "คุณ", seat: "ที่นั่ง", any: "ตรงไหนก็ได้", yearsLeft: "ปีที่เหลือ" },
  siDev: "บัญชีทดสอบในเครื่อง", siDevHint: "บัญชีนี้ใช้ทดสอบได้เฉพาะในคอมพิวเตอร์เครื่องนี้ ใช้บนเว็บไซต์จริงไม่ได้", siDevName: "ชื่อที่แสดงบนเว็บ", siDevGo: "เข้าใช้งาน",
  outOf: "/ 60", notJudged: "ยังไม่มีการให้คะแนน", judging: "กรรมการ AI กำลังอ่านข้อเสนอ…", judgeFailed: "กรรมการ AI ให้คะแนนไม่สำเร็จ", judgeRefused: "กรรมการ AI ปฏิเสธที่จะให้คะแนนข้อเสนอในรูปแบบที่ส่งมา", judgeOff: "ยังไม่ได้เปิดใช้กรรมการ AI",
  askAi: "ขอคะแนนจากกรรมการ AI", adjust: "ให้คะแนน", whyScores: "ทำไมถึงได้คะแนนเท่านี้?", adjusted: "แก้ไขคะแนนของฉัน", saveScores: "บันทึกคะแนน",
  drHint: "ให้คะแนนแต่ละเกณฑ์ได้ตั้งแต่ 0 ถึง 10 คะแนน คะแนนของคุณมีน้ำหนักเท่ากับ 1 เสียง ส่วนคะแนนจากกรรมการ AI มีน้ำหนักเท่ากับ 3 เสียง",
  aiOnly: "คะแนนจากกรรมการ AI เท่านั้น", aiPlus: "กรรมการ AI ร่วมกับผู้ให้คะแนน (คน):", peopleOnly: "ยังไม่มีคะแนนจาก AI · จำนวนผู้ให้คะแนน (คน):",
  objection: "ข้อโต้แย้งหลัก", improve: "ปรับอะไรแล้วคะแนนจะดีขึ้น", vision: "หนึ่งวันในปี 2600 ถ้าข้อเสนอนี้ได้ผล", ai: "AI",
  trTo: "แปลเป็นภาษาไทย", showOrig: "ดูต้นฉบับ", showTr: "ดูคำแปล", limitHit: "วันนี้คุณใช้ครบจำนวนที่กำหนดแล้ว ลองใหม่พรุ่งนี้",
  picHint: "PNG, JPEG หรือ WebP", picChoose: "เพิ่มภาพ", picChange: "เปลี่ยนภาพ", picRemove: "ลบภาพ",
  picUploading: "กำลังอัปโหลด…", picErrType: "เปิดไฟล์ภาพนี้ไม่ได้ ลองใช้ไฟล์ PNG, JPEG หรือ WebP", picErrBig: "ไฟล์ภาพยังใหญ่เกินไปแม้ลดขนาดแล้ว ลองใช้ภาพอื่น", picErrLimit: "วันนี้คุณอัปโหลดไฟล์ครบจำนวนที่กำหนดแล้ว ลองใหม่พรุ่งนี้", picErrFail: "อัปโหลดภาพไม่สำเร็จ ลองตรวจสอบการเชื่อมต่ออินเทอร์เน็ต แล้วอัปโหลดอีกครั้ง", picAlt: "ภาพประกอบข้อเสนอ:",
  drawBtn: "วาดเอง", drawTile: "วาดบนหน้าจอ", drawLoading: "กำลังเปิดพื้นที่วาดภาพ…", drawOn: "วาดลงบนภาพนี้", drawHint: "ใช้นิ้วหรือเมาส์วาดรูป เสร็จแล้วกด “ใช้ภาพวาดนี้”", drawUndo: "เลิกทำ", drawClear: "ล้างภาพ", drawDone: "ใช้ภาพวาดนี้", drawCancel: "ยกเลิก", drawColour: "สี", drawShade: "ระดับความเข้มของสี", drawSize: "ความหนาของเส้น",
  modelHint: "ไฟล์ .glb ไม่เกิน 10 MB", modelChoose: "เพิ่มโมเดล 3 มิติ", modelChange: "เลือกโมเดลอื่น", modelRemove: "ลบโมเดล",
  modelErrType: "ไฟล์นี้ไม่ใช่โมเดล 3 มิติแบบ .glb บันทึกโมเดลเป็นไฟล์ .glb แล้วลองอีกครั้ง", modelErrBig: "ไฟล์โมเดลใหญ่เกิน 10 MB ลองลดขนาดไฟล์หรือใช้โมเดลที่เรียบง่ายขึ้น", modelRotate: "ลากเพื่อหมุน ใช้สองนิ้วหรือเลื่อนล้อเมาส์เพื่อซูม", modelLoading: "กำลังโหลดโมเดล 3 มิติ…", modelAlt: "โมเดล 3 มิติของข้อเสนอ:",
  tabVisuals: "ทางแก้", visHead: "ทางแก้", visLede: "รวมข้อเสนอที่มีภาพวาด รูปภาพ หรือโมเดล 3 มิติ", visEmpty: "ยังไม่มีข้อเสนอที่มีภาพประกอบหรือโมเดล 3 มิติ", visPitch: "หาปัญหาที่อยากแก้",
  forProblem: "ทางแก้สำหรับ", likesWord: "ถูกใจ",
  roomAlt: "ห้องนั่งเล่นในบ้านไทยยุคปัจจุบัน บนจอทีวีเป็นภาพเมืองไทยปี 2600 ที่คึกคัก มีตึกสีเขียว รถไฟฟ้าลอยฟ้า แท็กซี่บินได้ และว่าว", introHook: "เวลาผ่านไปไวกว่าโฆษณาคั่นรายการเสียอีก ลองนึกดูสิว่าเมืองไทยในปี 2600 จะเป็นยังไง", tvLabel: "ไปยังภาพรวมประเทศไทยปี 2600",
  mapHint: "ลากเพื่อหมุนแผนที่ แล้วแตะจังหวัดเพื่อดูชื่อ", mapShow: "ดูปัญหาใน", mapAria: "แผนที่ประเทศไทยแบบ 3 มิติ แสดงทั้ง 77 จังหวัด เลือกภูมิภาคจากรายการด้านข้างเพื่อกรองปัญหา",
  report: "รายงานภาพหรือโมเดล", reported: "ส่งรายงานแล้ว ผู้ดูแลจะตรวจสอบ",
  modFeedback: "ความคิดเห็นจากผู้ใช้", modFeedbackEmpty: "ยังไม่มีความคิดเห็นส่งเข้ามา",
  modTab: "หน้าผู้ดูแล", modHead: "ภาพและโมเดลที่มีคนแจ้ง", modLede: "รายการนี้รวมภาพและโมเดล 3 มิติที่มีคนแจ้ง ลบสิ่งที่ไม่ควรอยู่บนเว็บ หรือเลือกเก็บไว้และล้างรายการแจ้ง", modEmpty: "ยังไม่มีรายการที่ถูกแจ้ง",
  modRemovePic: "ลบภาพ", modRemoveModel: "ลบโมเดล 3 มิติ", modKeep: "เก็บไว้", modReports: "รายงาน", modReport: "รายงาน", modNot: "หน้านี้สำหรับผู้ดูแล", modYourId: "รหัสบัญชีของคุณ:", modHow: "หากต้องการสิทธิ์ผู้ดูแล ให้เพิ่มรหัสบัญชีนี้ใน MODERATOR_IDS ในไฟล์ .env.local แล้วรีสตาร์ตเว็บไซต์",
  notFound: "ไม่พบปัญหานี้แล้ว",
};

export type Dict = typeof en;
export const dict = (lang: Lang): Dict => (lang === "th" ? th : en);
