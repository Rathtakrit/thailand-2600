import type { Scores, Verdict } from "../scoring";

/** Example problems shown on a fresh local database. Each is labelled "Example" in the UI. The same rows are in the hosted database. */
export const EXAMPLE_PROBLEMS = [
  {
    id: "pexample1",
    example: true,
    cat: "env",
    region: "north",
    title: "Every dry season the North breathes smoke for weeks",
    body: "From about February to April, smoke from field and forest burning settles over Chiang Mai, Chiang Rai and the valleys around them. Schools close, clinics fill with children and older people who cannot breathe well, and tourism stops.\n\nFarmers burn because clearing a steep field by hand or machine costs more than the crop earns. Bans are announced every year and the smoke comes back every year.",
  },
  {
    id: "pexample2",
    example: true,
    cat: "edu",
    region: "isan",
    title: "Small village schools lose their teachers and then their pupils",
    body: "In many Isan villages the primary school has a few dozen pupils and two or three teachers covering every grade and every subject. Young teachers ask to transfer after a year or two. Parents who can afford it send their children to the district town, the school shrinks further, and it is listed for merger.\n\nThe children who stay are the ones whose families have the least, and they get the least teaching.",
  },
  {
    id: "pexample3",
    example: true,
    cat: "society",
    region: "all",
    title: "ผู้สูงอายุในต่างจังหวัดอยู่ลำพัง ลูกหลานไปทำงานในเมือง",
    body: "หลายหมู่บ้านเหลือแต่ผู้สูงอายุกับเด็กเล็ก คนวัยทำงานย้ายไปทำงานในกรุงเทพฯ และเมืองอุตสาหกรรม ผู้สูงอายุจำนวนมากต้องเดินทางไกลเพื่อไปโรงพยาบาล ไม่มีคนพาไป และไม่มีคนดูแลเมื่อเจ็บป่วยกะทันหัน\n\nประเทศไทยกำลังเข้าสู่สังคมสูงวัยอย่างรวดเร็ว แต่ระบบดูแลระยะยาวในชุมชนยังพึ่งอาสาสมัครและครอบครัวเป็นหลัก",
  },
  {
    id: "pexample4",
    example: true,
    cat: "city",
    region: "bkk",
    title: "Parts of Bangkok flood after one hour of heavy rain",
    body: "Bangkok sits low on a river delta, the ground is sinking, and many canals that once drained the city have been filled in or built over. A single evening storm can put main roads under water, strand commuters for hours and flood ground-floor homes and shops in the same neighbourhoods every year.\n\nPumps and tunnels help the centre. The outer districts and the people living along canals wait longest for the water to go down.",
  },
];

/** The account the example problems and answers are posted under. */
export const EXAMPLE_USER = { id: "uexample", provider: "example", providerAccountId: "example", name: "Example" };

/** Sample verdicts written to the judge's rubric in lib/ai.ts; not produced by the site's AI judge. */
const verdict = (scores: Scores, notes: Verdict["notes"], objection: string, improve: string, vision: string): Verdict =>
  ({ scores, notes, objection, improve, vision, model: "sample" });

/** Example answers to the example problems, each with a sample verdict. */
export const EXAMPLE_SOLUTIONS = [
  {
    id: "sexample1",
    problemId: "pexample1",
    title: "Pay farmers for every field left unburned, checked from space",
    body: "What you would do\nEach district pays a fixed amount per rai to farmers whose fields show no fire in the dry season. Free satellite fire maps already show where burning happens, so checking costs little. Cooperatives rent out shared mulching and baling machines so clearing without fire is quick.\n\nWho pays\nA small share of provincial tourism and health budgets, which already pay for the smoke every year, plus buyers of the corn that is grown on these fields.\n\nWhy it would work\nFarmers burn because it is the cheapest way to clear. Paying for a clean field changes that sum without asking anyone to lose money.",
    verdict: verdict(
      { impact: 8, feasible: 6, equity: 7, sustain: 6, evidence: 5, hope: 6 },
      {
        impact: "Cutting field fires would clear the air for millions across the North.",
        feasible: "Satellite fire data and machine rental exist today; the payment system still needs building.",
        equity: "Money goes straight to small farmers, who are usually blamed rather than helped.",
        sustain: "It depends on payments continuing every year, which a budget cut could stop.",
        evidence: "It names the right cause but gives no pilot or figures.",
        hope: "Turns a yearly disaster into something a village can be paid to prevent.",
      },
      "Fires on forest land and across the border would not show up as anyone's field, so the smoke could stay even if every paid farmer stops burning.",
      "Add a pilot in one district with a target for fewer fire points and lower PM2.5.",
      "In March 2600 a school in Chiang Rai keeps its windows open while farmers bale last season's stalks for sale.",
    ),
  },
  {
    id: "sexample2",
    problemId: "pexample1",
    title: "Village pellet presses that turn corn stalks into fuel",
    body: "Give each group of villages a press that turns crop waste into fuel pellets, and sign long contracts with factories and power plants to buy them. The waste that is burned today becomes something farmers sell.",
    verdict: verdict(
      { impact: 6, feasible: 5, equity: 6, sustain: 6, evidence: 4, hope: 7 },
      {
        impact: "Could remove a large share of crop waste that is burned today.",
        feasible: "Collecting stalks from steep fields is the hard part and the pitch skips it.",
        equity: "Creates village jobs, though richer farmers with trucks may gain most.",
        sustain: "Burning pellets in plants still releases carbon, but far less smoke at ground level.",
        evidence: "No numbers on cost per tonne or on what buyers would pay.",
        hope: "Waste becomes income, an idea people can picture in their own village.",
      },
      "If pellets cost more to make than coal or gas costs to buy, no factory will sign a contract.",
      "Show the price a pellet must reach to beat burning, and who covers the gap in the first years.",
      "A truck collects bales of stalks from the village square on its way to the pellet plant by the river.",
    ),
  },
  {
    id: "sexample3",
    problemId: "pexample2",
    title: "A house and a five-year bonus for teachers who stay",
    body: "Teachers who choose a small village school get free housing next to the school and a bonus paid at the end of each year they stay, growing every year up to five years. Schools within an hour of each other share subject teachers on fixed days.",
    verdict: verdict(
      { impact: 7, feasible: 6, equity: 8, sustain: 5, evidence: 5, hope: 5 },
      {
        impact: "Stable teachers would lift learning for the children who have the fewest options.",
        feasible: "Housing and bonuses fit inside existing budgets if they replace other transfer costs.",
        equity: "Targets exactly the rural children who lose out today.",
        sustain: "Ongoing pay costs grow every year and need a steady source.",
        evidence: "Similar rural incentives exist in other countries, but none are named.",
        hope: "Modest; it fixes today's school rather than imagining a new one.",
      },
      "Money alone may not keep young teachers in a place with no friends, internet or career path.",
      "Add a route for local young people to train as teachers and return home, with the bonus starting then.",
      "Kru Noi starts her fourth year at the same village school and knows every family by name.",
    ),
  },
  {
    id: "sexample4",
    problemId: "pexample2",
    title: "One strong hub school with small schools linked to it",
    body: "Keep village schools open for the youngest grades, and link each to a hub school in the district. Older pupils travel to the hub three days a week by school van and learn from the village school on the other days through shared live classes.",
    verdict: verdict(
      { impact: 6, feasible: 6, equity: 6, sustain: 6, evidence: 4, hope: 6 },
      {
        impact: "Gives older pupils specialist teachers without closing the village school.",
        feasible: "Vans and video lessons are affordable; scheduling across schools is the hard part.",
        equity: "Keeps young children close to home, but travel time falls on poorer families.",
        sustain: "Shared teachers cost less than staffing every school in full.",
        evidence: "Online classes in rural schools have mixed results and the pitch cites none.",
        hope: "A middle path between closing schools and letting them shrink.",
      },
      "Live lessons fail where the internet drops, which is often in the villages that need them most.",
      "Say how the village days work without a stable connection.",
      "A van leaves the temple yard at 7 a.m. with twelve pupils headed for the science lab at the hub.",
    ),
  },
  {
    id: "sexample5",
    problemId: "pexample3",
    title: "ผู้ดูแลผู้สูงอายุประจำหมู่บ้านที่มีเงินเดือนจริง",
    body: "จ้างคนในหมู่บ้านเป็นผู้ดูแลผู้สูงอายุแบบมีเงินเดือนและผ่านการอบรม หนึ่งคนดูแลผู้สูงอายุประมาณสิบคน เยี่ยมบ้านทุกวัน วัดความดัน จัดยา และประสานรถไปโรงพยาบาล เงินมาจากกองทุนสุขภาพท้องถิ่นและงบดูแลระยะยาว",
    verdict: verdict(
      { impact: 8, feasible: 6, equity: 8, sustain: 5, evidence: 6, hope: 6 },
      {
        impact: "ผู้สูงอายุที่อยู่ลำพังจะมีคนดูแลทุกวัน ซึ่งช่วยได้มากเมื่อเจ็บป่วยกะทันหัน",
        feasible: "ต่อยอดจากอาสาสมัครสาธารณสุขที่มีอยู่แล้ว แต่ต้องหางบเงินเดือนเพิ่ม",
        equity: "ช่วยคนต่างจังหวัดและครอบครัวรายได้น้อยโดยตรง",
        sustain: "ค่าจ้างต้องจ่ายต่อเนื่อง และผู้สูงอายุจะเพิ่มขึ้นทุกปี",
        evidence: "มีระบบอาสาสมัครในชุมชนที่ทำงานอยู่แล้วเป็นฐาน แต่ไม่ได้ยกตัวเลข",
        hope: "ทำให้งานดูแลกลายเป็นอาชีพที่มีเกียรติในหมู่บ้าน",
      },
      "ถ้าเงินเดือนต่ำ คนหนุ่มสาวก็ยังเลือกไปทำงานในเมือง และตำแหน่งจะว่าง",
      "บอกว่าเงินเดือนควรเท่าไร และจะหาเงินส่วนนี้ได้อย่างไรเมื่อผู้สูงอายุเพิ่มขึ้น",
      "ทุกเช้าป้าแดงแวะบ้านยายสม วัดความดัน แล้วนั่งคุยกันก่อนไปบ้านถัดไป",
    ),
  },
  {
    id: "sexample6",
    problemId: "pexample3",
    title: "รถรับส่งไปโรงพยาบาลที่เรียกผ่านกลุ่มไลน์หมู่บ้าน",
    body: "ให้แต่ละตำบลมีรถตู้หนึ่งคันพร้อมคนขับ ผู้สูงอายุหรือเพื่อนบ้านนัดล่วงหน้าผ่านกลุ่มไลน์ของหมู่บ้าน รถจะรวบรวมคนที่มีนัดหมอวันเดียวกันไปด้วยกัน",
    verdict: verdict(
      { impact: 6, feasible: 7, equity: 7, sustain: 5, evidence: 4, hope: 5 },
      {
        impact: "แก้ปัญหาการเดินทางไปหาหมอ ซึ่งเป็นอุปสรรคใหญ่ของผู้สูงอายุ",
        feasible: "ใช้รถและแอปที่มีอยู่แล้ว เริ่มได้เร็ว",
        equity: "ช่วยคนที่ไม่มีรถและไม่มีลูกหลานอยู่ใกล้",
        sustain: "ค่าน้ำมันและคนขับต้องมีงบต่อเนื่องทุกปี",
        evidence: "ไม่มีข้อมูลว่ามีคนต้องการใช้มากน้อยแค่ไหน",
        hope: "เป็นการแก้ที่ใช้ได้จริง แต่ไม่ได้เปลี่ยนภาพอนาคตมากนัก",
      },
      "ผู้สูงอายุหลายคนใช้ไลน์ไม่เป็น การนัดจึงต้องพึ่งคนอื่นอยู่ดี",
      "เพิ่มวิธีนัดทางโทรศัพท์หรือผ่านผู้ใหญ่บ้าน สำหรับคนที่ไม่ใช้ไลน์",
      "เช้าวันอังคาร รถตู้ตำบลรับผู้สูงอายุหกคนจากสามหมู่บ้านไปโรงพยาบาลอำเภอ",
    ),
  },
  {
    id: "sexample7",
    problemId: "pexample4",
    title: "Give the water somewhere to go: sponge parks and reopened canals",
    body: "Every district turns its biggest empty plots and car parks into parks that sink below street level and hold rainwater during storms. Canals that were covered over are opened again where they still run underneath, and new buildings must keep a share of their land unpaved.",
    verdict: verdict(
      { impact: 7, feasible: 5, equity: 6, sustain: 8, evidence: 6, hope: 8 },
      {
        impact: "Holding water where it falls would cut flooding in many neighbourhoods at once.",
        feasible: "Land in Bangkok is expensive, and reopening canals means moving roads and people.",
        equity: "Helps outer districts, but canal-side homes could be pushed out by the works.",
        sustain: "Works with the delta instead of against it, and the parks keep paying back.",
        evidence: "Cities in the region already build sponge parks, and Bangkok has a few.",
        hope: "Pictures a greener city that lives with water.",
      },
      "Reopening canals under busy roads could cost more and take longer than the pitch admits.",
      "Start with a list of plots the city already owns and how much rain each could hold.",
      "After an evening storm in 2600, kids splash in the park pond on Lat Phrao while the road beside it stays dry.",
    ),
  },
  {
    id: "sexample8",
    problemId: "pexample4",
    title: "Pay less property tax if your building holds its own rain",
    body: "Buildings that store or soak up the rain falling on their roof and land, through tanks, green roofs or unpaved yards, get a property tax discount. The bigger the share they hold, the bigger the discount.",
    verdict: verdict(
      { impact: 5, feasible: 7, equity: 4, sustain: 7, evidence: 5, hope: 4 },
      {
        impact: "Each building holds a little, which adds up but will not stop big floods.",
        feasible: "A tax discount is simple to set up through existing property tax.",
        equity: "Mostly helps owners of large buildings, not renters along the canals.",
        sustain: "Tanks and green roofs keep working for decades with little upkeep.",
        evidence: "Similar rebates exist abroad, but the pitch does not show their effect.",
        hope: "Useful but small; it does not change how people see the city.",
      },
      "Those who flood worst rarely own buildings big enough to earn a discount that matters.",
      "Pair the discount with grants for small homes in the districts that flood most.",
      "A shophouse in Bang Kapi drains its roof into two green tanks that water the street trees in the dry season.",
    ),
  },
];
