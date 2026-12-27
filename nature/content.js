// every word on the site. One plain sentence per project, then only what matters.
const G = "https://github.com/vrun-systems26/";
export const PLACES = [
  { id: "bay", scene: "gate", name: "San Francisco Bay", short: "San Francisco", note: "My home", aria: "San Francisco Bay, my home" },
  { id: "tahiti", scene: "falls", name: "Fautaua Waterfall", short: "Tahiti", note: "Tahiti, winter break 2026", aria: "Fautaua Waterfall in Tahiti, where I spent winter break 2026" },
  { id: "athens", scene: "river", name: "Athens", short: "Athens", note: "Greece, where I hope to go next", aria: "Athens, Greece, where I hope to travel next" },
];
export const PAGES = [
  { id: "index", name: "Index", say: "A cabinet you can talk to: ask for something and a robot finds the right tray, brings it to you, then puts it back.",
    facts: [["Made for", "People who can't easily reach, search or remember"], ["Role", "Solo build, about $300 in parts"], ["Won", "1st overall at Bay Valley Hacks and NorCal Hacks 27"]],
    pics: [["index-1", "Index, a blue robotic cabinet of small trays, next to a laptop"], ["index-2", "Index from the side, showing its rail and wiring"], ["index-3", "The first day of the build, with parts laid out on a table"]],
    links: [["Watch the demo", "https://youtu.be/VH-3CrXZQcE"], ["Try it", "https://index-robot-cabinet.vercel.app"], ["Code", G + "IndeX"]] },
  { id: "fetch", name: "Fetch", say: "A trash can that drives itself to whoever calls it.",
    facts: [["Role", "Co-founder and hardware lead"], ["Won", "1st overall at CSI Hacks, out of 80+ teams"]],
    pics: [["fetch-1", "Fetch, a black trash can on yellow wheels"], ["fetch-2", "Fetch from the side, with its wheels and wiring"], ["fetch-3", "Fetch from the front, with its sensors and camera"]],
    links: [["Code", G + "Fetch-CSI-Hacks"]] },
  { id: "ceres", name: "Ceres", say: "A low-cost farm robot that spots sick leaves with its camera and tests the soil as it goes.",
    facts: [["Role", "Co-founder and hardware lead"], ["Won", "2nd in Open Hardware at the UC Berkeley Robotics Hackathon"]],
    pics: [["ceres-1", "Ceres, a small four-wheeled robot with a camera on top"], ["ceres-3", "Ceres's screen marking a diseased leaf"], ["ceres-2", "Ceres's electronics up close"]],
    links: [["Watch the demo", "https://www.youtube.com/watch?v=oX8thTSngGY"], ["Code", G + "Ceres/tree/master"]] },
  { id: "sweeper", name: "Street Sweeper", say: "A trash-collecting robot you drive by typing simple commands, so playing with it teaches you to code.",
    facts: [["Role", "Hardware and electronics, team of 4"], ["Won", "2nd in Interactive Learning at Milpitas Hacks"]],
    pics: [["street-sweeper-1", "Street Sweeper with a phone mounted as its camera"], ["street-sweeper-3", "Street Sweeper from the front"], ["street-sweeper-ui", "The Street Sweeper game's start screen"]],
    links: [["Code", G + "Street-Sweeper-Milpitas-Hacks"]] },
  { id: "recall", name: "Recall", say: "A two-minute daily voice check-in that helps families notice changes in how a parent speaks, a possible early sign of dementia.",
    facts: [["Role", "Solo project. A prototype, not medical advice"], ["Won", "High Honors at the Veritas AI Hackathon, top 30 of 1,000+"]],
    pics: [["recall-4", "Chart of Recall's average score at four stages, from 10 to 15 years before diagnosis to after symptoms"], ["recall-1", "Recall's result after one check-in"], ["recall-3", "One speaker's scores over the years"]],
    links: [["Code", G + "recall"]] },
  { id: "builds", name: "Side builds", cards: [
    ["Robotic arm", "An arm with a three-finger hand that I drive with a wireless remote.", "arm-2", G + "Bluetooth-Robotic-Arm"],
    ["WattWatch", "Clips onto a power cord and warns you when something is left on in an empty room.", "wattwatch-1", G + "WattWatch"],
    ["The Eclipse Lamp", "A lamp with a hidden camera that alerts your phone when it sees someone.", "eclipse-lamp-device", G + "The-Eclipse-Lamp"],
    ["MagLift", "A small crane that lifts things with a magnet. 2nd at my school's science fair.", "maglift"],
    ["Gaming mouse", "A mouse I designed from scratch, with arrow keys built into the shell.", "gaming-mouse", G + "Custom-Gaming-Mouse"],
    ["MARS-61", "Custom gears for a stronger robot arm. On hold for now.", "mars61"]] },
  { id: "software", name: "Software", cards: [
    ["Bob", "A voice assistant that watches your workbench and talks you through building electronics. 1st overall, Sapiens Hackathon.", "bob-1", "https://youtu.be/34twk9bzuDo", "Watch the demo"],
    ["Dial", "Send money home with one phone call, in your own language. Family picks up cash with a 6-digit code.", "dial-1", "https://dial-a-dollar.vercel.app", "Try it"],
    ["Arrival", "Turns a phone scan of a kitchen into a simulation where robots learn to work safely around people. I led safety on a team of 30.", "arrival-2", "https://arrival.exealabs.org", "See it"]] },
  { id: "now", name: "Currently", rows: [
    ["Quicksilver 604", "My school's robotics team. I also teach LEGO robotics to younger students."],
    ["Synopsys Championship", "My science fair project: pipe-inspection robots that talk to each other through vibrations."],
    ["Hackathon Club", "Co-founder and vice president, about 50 members."],
    ["Almaden Hacks", "Co-founder of a free San Jose hackathon, June 2027.", "https://almadenhacks.com/"],
    ["GrandHacks", "Co-founder of an overnight hackathon for Bay Area students."],
    ["USAAI", "President of Leland High's chapter, with weekly AI lessons."],
    ["Speech", "Impromptu and national extemp."]] },
  { id: "awards", name: "Awards", awards: [
    ["1st", "NorCal Hacks 27", "Index"], ["1st", "Bay Valley Hacks", "Index"], ["1st", "Sapiens Hackathon", "Bob"], ["1st", "CSI Hacks", "Fetch"],
    ["2nd", "UC Berkeley Robotics Hackathon, Open Hardware", "Ceres"], ["2nd", "Milpitas Hacks, Interactive Learning", "Street Sweeper"], ["2nd", "Leland Science Fair", "MagLift"], ["2nd", "Jon Lewis SVUDL, Novice Impromptu", "Speech"],
    ["Top 10", "ML Empowerment Build Challenge", "Index"], ["Top 30", "Veritas AI Hackathon, High Honors", "Recall"], ["Hon. mention", "STEM2CONNECT AI Hackathon", "Index"], ["37th", "Coast Forensic League, Open Impromptu", "of 130"], ["1st Dan", "Taekwondo black belt", "2024"]] },
];
