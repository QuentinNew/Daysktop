import { Entry } from '../../app/entries/entry.model';
import { ACTIVITY, MOOD } from './categories';

type Day = [
  date: string,
  mood: keyof typeof MOOD,
  activities: (keyof typeof ACTIVITY)[],
  note: string | null,
];

const OCTOBER_2026: Day[] = [
  ['10-01', 'stressed', ['moving', 'anxious', 'call'], "Two days before the move and half my life is still not in a box. Mum called to ask if I had labelled everything. I have labelled one box. It says 'stuff'."],
  ['10-02', 'okay', ['moving', 'exhausted', 'friends'], 'Last evening in the old flat. Sam came over, we ate pizza on the floor because the table was already taken apart. Strange to hear the rooms echo.'],
  ['10-03', 'proud', ['moving', 'friends', 'family', 'sunny'], 'I moved out! Four trips, one van, zero broken plates. Lea carried the sofa up three floors and will remind me of it until I die.'],
  ['10-04', 'good', ['moving', 'games', 'rest'], 'First morning in my own place. No curtains, so I woke up with the sun. Unpacked the console before the pans and started a new farm in Stardew Valley. Priorities.'],
  ['10-05', 'stressed', ['office', 'anxious'], 'First day at the new job. I met around thirty people and remember four names. Priya showed me the good coffee machine, the one nobody tells you about.'],
  ['10-06', 'okay', ['office', 'exhausted'], 'Spent the whole day installing tools and asking for access rights. My biggest achievement was getting a badge that opens the door.'],
  ['10-07', 'good', ['office', 'shopping', 'plants'], 'Came back from the shop with a monstera instead of a shower curtain. Named it Gerald. He gets the spot by the window.'],
  ['10-08', 'good', ['remote', 'series', 'cooking'], 'First episode of Severance, just after a day of work, in a room with white walls. Bad idea, or the perfect one.'],
  ['10-09', 'proud', ['office', 'excited'], 'My first pull request got merged! Three lines and a typo fix, but it is in production and it is mine.'],
  ['10-10', 'good', ['diy', 'decorating', 'friends'], 'Sam helped me build the bookshelf. We put one board upside down and noticed at the very end. It has character now.'],
  ['10-11', 'good', ['running', 'sunny', 'plants'], 'First run in the new neighbourhood. Found a canal, a bakery and a very judgmental heron. 5 km without stopping.'],
  ['10-12', 'stressed', ['office', 'anxious', 'rainy'], 'Everyone in the meeting used acronyms and I nodded for an hour. Made a list to ask Priya tomorrow.'],
  ['10-13', 'good', ['office', 'reading'], 'Priya explained all eleven acronyms, and two of them she did not know either. Started Dune in the evening. There is a glossary. I feel at home.'],
  ['10-14', 'okay', ['remote', 'cleaning', 'rainy'], null],
  ['10-15', 'angry', ['frustrated', 'call', 'exhausted'], 'The landlord now says the broken heater was "already mentioned" to me. It was not. Forty minutes on the phone being calm, then I shouted at a cushion.'],
  ['10-16', 'okay', ['office', 'running'], 'Ran angry. My fastest 5 km so far, thanks to the heater.'],
  ['10-17', 'good', ['climbing', 'friends'], 'Tried the climbing gym with Noah. My forearms stopped working after an hour and I could not open my water bottle. Going back next week.'],
  ['10-18', 'radiant', ['games', 'rest', 'rainy'], 'Started Outer Wilds. I took off, admired the view, missed the moon and flew straight into the sun. Twenty minutes later the sun came for me anyway. I have so many questions.'],
  ['10-19', 'good', ['office', 'cooking'], 'Cooked a real curry with real spices, in a kitchen where I now know where the spoons are.'],
  ['10-20', 'stressed', ['office', 'exhausted'], 'My change broke the test environment for the whole team. Nobody was mad. I was mad enough for everyone.'],
  ['10-22', 'good', ['remote', 'plants', 'decorating'], 'Gerald has a new leaf! Also hung the first picture in the living room. Only two holes in the wall for one nail, a personal best.'],
  ['10-23', 'okay', ['office', 'series'], 'Finished the first season of Severance. That last episode should come with a medical warning.'],
  ['10-24', 'good', ['climbing', 'friends', 'party'], 'Finished my first blue route while Noah shouted very bad advice from below. Drinks after, and we booked tickets for the Halloween weekend at the theme park.'],
  ['10-25', 'good', ['walk', 'sunny', 'reading'], 'The clocks changed, so I got one more hour and gave it to Dune. Long walk by the canal, all the trees are orange.'],
  ['10-26', 'okay', ['office', 'rainy'], 'The kind of Monday that has nothing to say for itself.'],
  ['10-27', 'proud', ['office', 'grateful'], 'Presented my first feature to the team. My voice was shaking for two sentences and then it was fine. Priya sent me a thumbs up from the back of the room.'],
  ['10-28', 'good', ['remote', 'games'], 'Fell through a black hole in Outer Wilds and came out on the other side of the solar system. I screamed. The neighbours must love me.'],
  ['10-29', 'down', ['office', 'rainy', 'exhausted'], 'It gets dark so early. The flat felt too quiet tonight. I called nobody and I probably should have.'],
  ['10-30', 'good', ['office', 'shopping', 'excited'], 'Bought ponchos, snacks and a pumpkin. Tomorrow: roller coasters.'],
  ['10-31', 'radiant', ['park', 'friends', 'excited'], 'Halloween at the theme park with Sam, Noah and Lea! Six roller coasters, the big wooden one twice, the last ride in the dark and the fog. My voice is gone. Best day since the move.'],
];

const NOVEMBER_2026: Day[] = [
  ['11-01', 'good', ['rest', 'plants'], 'Everything hurts, mostly my neck. Watered Gerald, ate leftover sweets, did not go outside. No regrets.'],
  ['11-02', 'okay', ['office', 'rainy'], 'It has been raining since the weekend. My shoes have given up.'],
  ['11-03', 'good', ['remote', 'series'], 'Started Arcane because everyone at work kept insisting. They were right, every frame could be on my wall.'],
  ['11-04', 'stressed', ['office', 'exhausted'], 'Deadline moved from the 20th to the 13th. Nobody could explain why.'],
  ['11-05', 'angry', ['office', 'frustrated', 'rainy'], 'Someone in the meeting presented my idea as theirs, word for word. I said nothing and then thought about it all evening. I am angry at them, and a bit at me.'],
  ['11-06', 'stressed', ['office', 'call'], 'Told Lea about yesterday. She said: "write down what you want to say, then say it." I wrote it down. That is step one.'],
  ['11-07', 'good', ['games', 'rest', 'stormy'], 'Storm outside, Hades inside. I have died eleven times and I pet the dog after each one. He is the real reason I go home.'],
  ['11-08', 'down', ['stormy', 'rest'], 'The wind took the plant pots from the balcony. Lost the basil and the thyme. Silly to be sad about basil, but here we are.'],
  ['11-09', 'proud', ['office', 'grateful'], 'I said it. Calmly, face to face. They apologised and corrected it in front of the team. My hands were shaking under the table, but I said it.'],
  ['11-11', 'good', ['reading', 'rest', 'rainy'], 'Finished Dune under a blanket with a litre of tea. The rain was so loud that a book about a desert felt like a joke.'],
  ['11-12', 'stressed', ['office', 'exhausted'], 'Worked until nine. Dinner was cereal.'],
  ['11-13', 'proud', ['office', 'party'], 'We shipped it! On the 13th, on a Friday, and nothing burned. The team went for a drink and I even remembered all the names.'],
  ['11-14', 'radiant', ['theatre', 'friends'], 'Went to see Cyrano with Noah. I knew the ending and I cried anyway, and so did the man in front of us. Walked home reciting the nose monologue very badly.'],
  ['11-15', 'good', ['decorating', 'diy'], 'Painted the bedroom wall dark green. There is paint on my elbow, on the door handle and somehow on Gerald. The wall looks great.'],
  ['11-16', 'okay', ['office', 'rainy'], null],
  ['11-17', 'down', ['remote', 'stormy', 'exhausted'], 'Third grey week in a row. I did not leave the flat, I did not even open the curtains. I looked back through my old diary notes and could not find anything in them.'],
  ['11-18', 'good', ['remote', 'project', 'excited'], 'Could not stop thinking about yesterday. What if there was an app to browse my diary properly, with a big calendar and a real search? Made an empty GitHub repository. It has a README and a lot of ambition.'],
  ['11-19', 'good', ['office', 'project'], 'The diary app shows a list of days. An ugly list, but MY ugly list.'],
  ['11-20', 'okay', ['office', 'climbing'], 'Climbed badly, laughed a lot. Fell off the same blue route four times.'],
  ['11-21', 'proud', ['project', 'rainy'], 'Whole Saturday on the diary app. It has a calendar with little coloured faces now. Seeing November all orange explained a lot about my November.'],
  ['11-22', 'radiant', ['games', 'rest'], 'I finished Outer Wilds. I will not write anything about it here, future me deserves to forget it and play it again. I just sat there during the credits.'],
  ['11-23', 'stressed', ['office', 'anxious'], 'Trial period review on Friday. I am sure it is fine. I have been sure it is fine about forty times today.'],
  ['11-24', 'angry', ['frustrated', 'call', 'rainy'], 'The heater died again, in the week it froze. The landlord "will see". I worked with gloves on. I am SO tired of being polite.'],
  ['11-25', 'good', ['remote', 'grateful'], 'A technician came at 8 and fixed it in ten minutes. Ten minutes! Two months of phone calls for ten minutes. But it is warm, it is so warm.'],
  ['11-27', 'proud', ['office', 'party', 'call'], 'Trial period: passed! "We are very happy to have you." Called Mum from the street, she was louder than the traffic.'],
  ['11-28', 'good', ['family', 'cooking', 'decorating'], 'Mum and Lea came for lunch, first family meal at my place. Mum rearranged my cupboards. It is actually better, but I will not tell her.'],
  ['11-29', 'good', ['games', 'plants'], 'I escaped! After thirty-something tries I finally beat the last boss of Hades, with 12 health left. Then the game told me it was only the beginning.'],
  ['11-30', 'okay', ['remote', 'running'], 'Cold run, blue sky, ears frozen. Repotted the two survivors of the storm and moved them inside.'],
];

const DECEMBER_2026: Day[] = [
  ['12-01', 'good', ['office', 'decorating', 'gifts'], 'Opened the first door of the advent calendar at 7 in the morning like an adult. Started the gift list: five people, two ideas.'],
  ['12-02', 'stressed', ['remote', 'games', 'frustrated'], 'Started Celeste. I died 214 times in one evening and the game says I should be proud of that.'],
  ['12-03', 'okay', ['office', 'rainy'], 'Secret Santa at work: I got the one person I have never talked to.'],
  ['12-04', 'good', ['office', 'project'], 'Someone I do not know put a star on my diary app on GitHub. One star! I have looked at it nine times.'],
  ['12-05', 'good', ['decorating', 'shopping', 'friends'], 'Sam helped me carry a Christmas tree home on the tram. People smiled at us, needles everywhere. It is slightly too tall for the room and I love it.'],
  ['12-06', 'good', ['games', 'cooking', 'rainy'], 'Started Silksong and got so beaten up by the first bosses that I made an omelette, just to remember what being good at something feels like.'],
  ['12-07', 'stressed', ['office', 'exhausted'], 'Every team wants everything before the holidays.'],
  ['12-08', 'good', ['remote', 'project'], 'Added a search to the diary app. Typed "basil" and found the storm. It works, and I am a little moved, about basil, again.'],
  ['12-10', 'down', ['office', 'stormy', 'exhausted'], 'Sleet, a cancelled train and an hour on a platform. Got home soaked and went to bed at nine.'],
  ['12-11', 'good', ['office', 'gifts'], 'Asked a few people about my Secret Santa person. He grows chillies on his balcony! Found a kit of seeds with ridiculous names. Perfect.'],
  ['12-12', 'proud', ['climbing', 'friends'], 'Sent my first red route!! Noah filmed it. In the video you can clearly hear me swear at the last hold.'],
  ['12-13', 'good', ['gifts', 'diy', 'rest'], 'Making a frame for Mum with a photo of the three of us on moving day. Sanded it by hand while listening to the rain. A slow, good Sunday.'],
  ['12-14', 'okay', ['office'], null],
  ['12-15', 'angry', ['frustrated', 'gifts', 'call'], 'The parcel with Lea\'s gift is "delivered". Not to me, not to a neighbour, not to anyone. Two hours of hold music. I know that song by heart now and I hate it.'],
  ['12-16', 'good', ['remote', 'gifts', 'grateful'], 'The parcel was at the bakery. The BAKERY. The baker had kept it warm next to the bread for two days. Bought six croissants out of gratitude.'],
  ['12-17', 'radiant', ['theatre', 'friends'], 'Improv theatre with Sam. They asked the audience for a job and I shouted "heater technician" before thinking. Twenty minutes of pure revenge.'],
  ['12-18', 'good', ['office', 'party', 'gifts'], 'Secret Santa day. He opened the chilli seeds and talked to me about soil for half an hour. I got a tiny watering can. Somebody told them about Gerald.'],
  ['12-19', 'proud', ['games', 'rest'], 'Reached the summit in Celeste. 1,983 deaths. When the climb and the music came together at the end I had to put the controller down for a minute.'],
  ['12-20', 'good', ['gifts', 'friends', 'decorating'], 'Saw Dune at the cinema with Noah and whispered book facts until he moved one seat away. Then wrapped the gifts. I can cook a little, code a little, climb a little. I cannot wrap a teapot.'],
  ['12-21', 'okay', ['office', 'running'], 'Shortest day of the year. Ran at lunch to catch some of the light.'],
  ['12-22', 'proud', ['remote', 'project'], 'Merged the last big piece of the diary app before the holidays and imported my own entries. Three months of my life on one screen. The orange weeks end, every time.'],
  ['12-23', 'good', ['office', 'excited', 'cleaning'], 'Last day of work this year. Closed the laptop with a sound I will remember.'],
  ['12-24', 'radiant', ['family', 'cooking', 'gifts'], 'Christmas Eve at Mum\'s. She opened the frame, said nothing and hugged me for a long time. Lea says the teapot was "wrapped by a bear".'],
  ['12-25', 'good', ['family', 'rest', 'grateful'], 'Pyjamas until four. Leftovers, a board game and a very serious argument about the rules.'],
  ['12-26', 'good', ['walk', 'family', 'sunny'], 'Finally a cold and clear day. Walked in the forest with Lea, frost on everything. We talked about next year without any panic.'],
  ['12-27', 'good', ['games', 'plants', 'rest'], 'Back home. Gerald survived without me and has made another leaf out of spite. Quiet evening on the farm in Stardew Valley, it is winter there too.'],
  ['12-28', 'good', ['project', 'remote'], 'Two stars and one bug report on the diary app! Somebody else is reading their days with it. I fixed the bug before breakfast.'],
  ['12-29', 'okay', ['cleaning', 'rainy'], 'Cleaned the whole flat and found the shower curtain I bought in October.'],
  ['12-30', 'good', ['climbing', 'friends', 'shopping'], 'Last climb of the year, then shopping for tomorrow. Eleven people are coming. I own six chairs.'],
  ['12-31', 'radiant', ['party', 'friends', 'grateful'], 'Eleven people, six chairs, one very decorated monstera. In October this flat was an echo and a box labelled "stuff". Happy new year, Alex. You did well.'],
];

const JANUARY_2027: Day[] = [
  ['01-01', 'good', ['rest', 'friends', 'grateful'], 'Woke up at noon with confetti in my hair, Sam asleep on the couch and a party hat on Gerald. One resolution: keep writing something every day.'],
];

function toEntries(year: number, days: Day[]): Omit<Entry, 'id'>[] {
  return days.map(([date, mood, activities, note]) => ({
    localDate: `${year}-${date}T00:00:00.000Z`,
    note,
    isFavorite: false,
    mood: MOOD[mood],
    activities: activities.map((key) => ACTIVITY[key]),
  }));
}

export const ENTRIES: Entry[] = [
  ...toEntries(2026, [...OCTOBER_2026, ...NOVEMBER_2026, ...DECEMBER_2026]),
  ...toEntries(2027, JANUARY_2027),
]
  .map((entry, index) => ({ id: index + 1, ...entry }))
  .reverse();
