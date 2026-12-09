import type { CritKey, Lang } from "./content";

/** The people to contact. GitHub profile links only: no personal email addresses in a public repo. */
export const CONTACTS = [
  { name: "Pincassociation", icon: "cake" as const, url: "https://github.com/Pincassociation", role: { en: "Created Thailand 2600: the idea, the design and the whole build.", th: "ผู้สร้าง Thailand 2600 ทั้งแนวคิด การออกแบบ และการพัฒนาเว็บไซต์ทั้งหมด" } },
  { name: "Rathtakrit", icon: "kiwi" as const, url: "https://github.com/Rathtakrit", role: { en: "Looks after the house rules for how the project is run.", th: "ดูแลกติกาภายในสำหรับการทำงานของโครงการ" } },
];

const en = {
  tab: "About",
  eyebrow: "About Thailand 2600",
  title: "Say what is wrong. Show how to fix it.",
  lede: "B.E. 2600 is about 30 years away. Long enough to change big things, close enough to live in.",
  pavilionLabel: "Pavilion of the six scoring criteria",
  pavilionHint: "Drag to turn it. Tap a pillar to see what it holds up.",
  pillars: {
    impact: "The judge looks for a clear change in daily life and an explanation of who benefits.",
    feasible: "The judge looks for practical first steps, who will take them, and how they will be paid for.",
    equity: "The judge looks for barriers that could leave people out and how the idea would remove them.",
    sustain: "The judge looks for a way to keep the idea running without draining natural resources or public funds.",
    evidence: "The judge looks for data or examples that show why the idea could work here.",
    hope: "The judge looks for a new possibility for Thailand that people can picture in everyday life.",
  } satisfies Record<CritKey, string>,
  howHead: "How it works",
  steps: [
    ["Name a problem", "Smoke, floods, a school with no teacher."],
    ["Pitch a fix", "Write it, draw it, or add a 3D model."],
    ["Scored in the open", "AI scores first. People adjust it."],
  ],
  goalsHead: "Our goals",
  goals: [
    "Make problems easy to say",
    "Turn complaints into pitches",
    "Judge ideas fairly, in the open",
    "Help people picture a better life",
  ],
  stopHead: "What is stopping us",
  stopLede: "Tap one to read more.",
  stops: [
    ["Problems feel too big for one person", "When smoke and floods come back every year, it’s easy to think nothing will change."],
    ["Speaking up goes nowhere", "A problem raised online is often forgotten in days, with no one offering a fix."],
    ["This month comes first", "When bills and debt are on your mind, it’s hard to think thirty years ahead."],
    ["Where you are born decides too much", "Good schools, hospitals and jobs are harder to reach if you live far from a big city."],
    ["The future feels like somewhere else", "It’s hard to plan for a place you’re not sure you’ll stay in."],
    ["The world changes faster than our plans", "A hotter climate and new technology can upend plans before they get started."],
  ],
  stopEnd: "None of this is a reason to stop. It is the reason this site exists.",
  contactHead: "Want to help?",
  contactLede: "Teachers, students, researchers, funders: say hi.",
  contactOn: "on GitHub",
  feedback: "Feedback",
  feedbackSoon: "A feedback form is coming soon. Until then, reach us on GitHub.",
};

const th: typeof en = {
  tab: "เกี่ยวกับ",
  eyebrow: "เกี่ยวกับ Thailand 2600",
  title: "บอกว่าอะไรคือปัญหา แล้วแสดงว่าจะแก้อย่างไร",
  lede: "พ.ศ. 2600 อยู่ห่างออกไปราว 30 ปี นานพอจะเปลี่ยนเรื่องใหญ่ และใกล้พอที่เราจะได้อยู่เห็น",
  pavilionLabel: "ศาลาเกณฑ์การให้คะแนนทั้งหกข้อ",
  pavilionHint: "ลากเพื่อหมุน แตะเสาเพื่อดูว่าค้ำอะไรไว้",
  pillars: {
    impact: "ผู้ให้คะแนนดูว่าข้อเสนอจะทำให้ชีวิตประจำวันดีขึ้นอย่างไร และใครจะได้ประโยชน์",
    feasible: "ผู้ให้คะแนนดูว่าจะเริ่มลงมืออย่างไร ใครรับผิดชอบ และใช้งบจากไหน",
    equity: "ผู้ให้คะแนนดูว่ามีอุปสรรคอะไรที่อาจทำให้บางคนเข้าไม่ถึง และข้อเสนอจะลดอุปสรรคเหล่านั้นอย่างไร",
    sustain: "ผู้ให้คะแนนดูว่าจะทำให้ข้อเสนอนี้เดินหน้าต่อได้อย่างไร โดยไม่ใช้ทรัพยากรธรรมชาติหรืองบรัฐจนเกินกำลัง",
    evidence: "ผู้ให้คะแนนมองหาข้อมูลหรือตัวอย่างที่ช่วยอธิบายว่าทำไมข้อเสนอนี้จึงน่าจะใช้ได้ในพื้นที่นี้",
    hope: "ผู้ให้คะแนนมองหาแนวคิดใหม่ที่ช่วยให้คนจินตนาการได้ว่าชีวิตประจำวันในไทยจะเปลี่ยนไปอย่างไร",
  },
  howHead: "ใช้งานอย่างไร",
  steps: [
    ["บอกปัญหา", "ควัน น้ำท่วม หรือโรงเรียนที่ไม่มีครู"],
    ["เสนอทางแก้", "เขียน วาด หรือแนบโมเดล 3 มิติ"],
    ["ให้คะแนนแบบเปิดเผย", "AI ให้คะแนนก่อน แล้วคนช่วยปรับคะแนน"],
  ],
  goalsHead: "เป้าหมายของเรา",
  goals: [
    "ทำให้การบอกปัญหาเป็นเรื่องง่าย",
    "เปลี่ยนเสียงบ่นให้เป็นข้อเสนอ",
    "ตัดสินไอเดียอย่างเป็นธรรมและเปิดเผย",
    "ช่วยให้ผู้คนเห็นภาพชีวิตที่ดีกว่า",
  ],
  stopHead: "อะไรที่ยังขวางเราอยู่",
  stopLede: "แตะทีละข้อเพื่ออ่านต่อ",
  stops: [
    ["ปัญหาดูใหญ่เกินกว่าคนเดียวจะแก้", "พอควันกับน้ำท่วมกลับมาทุกปี ก็อดคิดไม่ได้ว่าคงไม่มีอะไรเปลี่ยน"],
    ["พูดไปก็ไม่เกิดอะไรขึ้น", "ปัญหาที่คนพูดถึงในโลกออนไลน์มักถูกลืมในไม่กี่วันโดยไม่มีใครเสนอทางแก้"],
    ["ต้องผ่านเดือนนี้ให้ได้ก่อน", "เมื่อยังต้องกังวลเรื่องค่าใช้จ่ายกับหนี้สิน ก็ยากจะคิดไปถึงอีกสามสิบปีข้างหน้า"],
    ["เกิดที่ไหนกำหนดชีวิตมากเกินไป", "คนที่อยู่ไกลเมืองใหญ่เข้าถึงโรงเรียน โรงพยาบาล และงานดี ๆ ได้ยากกว่า"],
    ["อนาคตดูเหมือนอยู่ที่อื่น", "ยากที่จะวางแผนอนาคตในที่ที่เราไม่แน่ใจว่าจะอยู่ต่อ"],
    ["โลกเปลี่ยนเร็วกว่าแผนของเรา", "อากาศที่ร้อนขึ้นและเทคโนโลยีใหม่ ๆ อาจทำให้แผนใช้ไม่ได้ก่อนจะเริ่มลงมือ"],
  ],
  stopEnd: "ทั้งหมดนี้ไม่ใช่เหตุผลให้หยุด แต่เป็นเหตุผลที่เว็บไซต์นี้เกิดขึ้น",
  contactHead: "อยากช่วยไหม",
  contactLede: "ครู นักเรียน นักวิจัย ผู้ให้ทุน ทักมาได้เลย",
  contactOn: "บน GitHub",
  feedback: "ส่งความคิดเห็น",
  feedbackSoon: "แบบฟอร์มรับความคิดเห็นกำลังจะมาเร็ว ๆ นี้ ระหว่างนี้ติดต่อเราได้ทาง GitHub",
};

export const aboutText = (lang: Lang) => (lang === "th" ? th : en);
