// The night the capital fell, beat by beat. Plain data and arithmetic, so the game and the server read the same night.
// The heart of the Rift beat ten thousand times that night, once a second from midnight; ten floors went down, a thousand
// beats each. Every numbered hero is one of those beats. The hundred moments below are told in order, a hundred beats each.
import { SUPPLY } from './places.mjs';
export const BEATS = 10000, PER_FLOOR = 1000, PER_MOMENT = 100;
/** The floors, from the gate to the heart. Names as in src/worlds.ts. */
export const NIGHT = [
  { name: 'Breach Deck', lines: [
    'No thunder. The gate guards look up, and one of them laughs, because he does not know what else to do.',
    'The light is cold and the colour of deep water. Every dog in the city lies down at the same time.',
    'It is quiet enough to hear iron falling. The first piece goes through the roof of the toll house and does not stop at the cellar.',
    'The sergeant has the gate shut. He has practised for everything that could come through it. Nothing comes through it.',
    'The square tilts. Not much. Enough for the apples to leave their stalls and roll, all together, toward the middle.',
    'The gate is opened again, outward. Carts first, then people without carts. Then the sergeant stops counting and just holds it.',
    'An old lamplighter is walking the wrong way, into the city, lighting lamps as he goes. He says it will be dark down there.',
    'A small child has hold of his coat. He asks whose she is. Nobody in the square stops to look.',
    'The hinges go. The guards put their backs to the gate, and it stays up because they stay.',
    'The gate deck goes down all in one piece, like a drawer being shut. The crest is the last thing anyone sees of it.' ] },
  { name: 'Cinder Nave', lines: [
    'The cathedral doors are open. They have never had a lock, and tonight that is a kindness.',
    'A stone the size of a fist comes through the roof and lands in the font. The water boils, politely at first.',
    'The choir keeps singing. Somebody has to be louder than the roof.',
    'The bishop gives the order to save the silver. The bell boys save the bishop.',
    'The rafters catch. They are nine hundred years dry, and they have been waiting.',
    'Wax runs down the steps in every colour of the windows. People try not to slip on the saints.',
    'The lamplighter lights the lamp by the west door. The whole roof is burning, and he still does it.',
    'They pass the children out along the pews, hand to hand, like buckets. The count comes out one short. They count again, running.',
    'The last hymn has a verse that everyone forgets. Tonight they remember it.',
    'The floor opens under the altar, slowly, like a hand. The nave goes down burning. It will burn for a year.' ] },
  { name: 'Cable Catacombs', lines: [
    'Under the nave the dead lie in rows, and between them run the cables that feed the city its light. Nobody ever asked the dead.',
    'The lights flicker in order, one tomb after another, as if somebody were walking through and checking.',
    'People come down here because it is stone, and stone has always been safe. It is a fair thought.',
    'Someone reads out the names on the lids, to keep the children busy. The children start to answer for them.',
    'The cables pull tight. Something far below has taken hold of the other end.',
    'A crew cuts the line to save the quarter above. They stand there in the dark, pleased with themselves, and hear it chewing.',
    'The lamplighter finds the stair by its draught. "Left hand on the wall," he says. Sixty left hands go to the wall.',
    'A mason props the last arch with his own cart. It holds for nine minutes. He had promised ten.',
    'The lids are open now. Nobody remembers opening them.',
    'The tombs go down in their rows, in good order, as they were laid. It is the neatest thing that happens all night.' ] },
  { name: 'Choir of Wires', lines: [
    'Every wire in the city runs through this hall: from the bells, the gates, the cranes. Tonight they all move.',
    'Together they make a chord. Those who heard it will tell you it was beautiful, and then ask you not to repeat that.',
    'The tuners stay at their pegs. If one string goes slack, a bridge somewhere goes with it.',
    'They hold the Weavers\' Bridge until the last cart is over. Then they let it go, and shake out their hands.',
    'A wire parts. It takes the lamp out of a woman\'s hand and leaves the hand. She says thank you to it.',
    'Suits of armour hang here for the spring parade, empty, on hooks. One of them raises an arm.',
    'The clock strikes one. Every wire in the hall strikes it too.',
    'The child sings the note back at them. The wires wait until she has finished.',
    'A tuner ties a letter to the longest wire and plucks it. The letter goes up into the dark, to whoever is left at the top.',
    'The strings go one after another, from low to high. The last is too high to hear. Then there is no hall.' ] },
  { name: 'Slag Foundry', lines: [
    'The night shift has heard nothing. The foundry is always this loud.',
    'A boy runs in to say that the city is falling. They ask him which part.',
    'The furnaces were filled at midnight for a week of work. Nobody knows how to put them out. Nobody has ever wanted to.',
    'There is a mould on the floor for a new bell. They pour it anyway. Metal that hot has to go somewhere.',
    'A marshal walks down the casting floor in full armour, giving orders to the fire. The fire does not take them. He keeps walking.',
    'The smiths leave their hammers on the anvils, heads to the left, the way you do when you are coming back.',
    'Someone stops to chalk half a recipe on the wall, in case. The chalk burns off. The words stay.',
    'The lamplighter fills his lamp from the quench oil and leaves a coin on the barrel.',
    'Slag comes over the sill like slow bread. The old hands walk out ahead of it, not running, holding the young ones by the belt.',
    'The floor goes down with every furnace lit. From above it looks like a second sunset.' ] },
  { name: 'Drowned Reliquary', lines: [
    'Water comes up the stairs as politely as a guest.',
    'The saints lie here under glass, each with a label. The water reads the labels, one shelf at a time.',
    'Two sisters carry out the hand of a saint. It is a small hand. They take turns.',
    'The river has lost its bed and is looking for another. It likes it here.',
    'A ferryman rows in through the upper window and asks, as he would at any landing, who is crossing.',
    'He takes thirty in a boat for twelve. The water lets him, once.',
    'He comes back. Nobody asked him to. He comes back four times.',
    'The fifth time, the window is under the water.',
    'The lamplighter walks along the tops of the shelves with the child on his shoulders. She is the one holding the lamp now.',
    'The hall fills to the ceiling and sinks, quite gently, with the candles still burning behind the glass.' ] },
  { name: 'Lantern Spine', lines: [
    'The Spine is the long stair through the middle of the city: nine hundred steps, a lamp at every tenth. The old man has lit them every evening of his life.',
    'People on the stair have stopped asking which way is up. They ask which way is lit.',
    'Voices call from the side passages, by name. Some of them get the names right.',
    '"Follow the lamps," the lamplighter tells everyone who passes. "Not the voices. The lamps do not know who you are."',
    'Far below, a lamp goes out. Then the one above it.',
    'A soldier stands on the four hundredth step and tells the dark that this stair is closed. It stays closed for a good while.',
    'A woman turns back for a voice. Two strangers carry her up by the elbows, still arguing.',
    'The child asks if he minds that they are the only ones going down. He says he has never liked a crowd.',
    'Everyone who is going up has gone up. He looks back at the stair, all of it lit, with nobody on it. He says it never looked better.',
    'The Spine breaks in the middle. The lamps fall in one long line, still burning, and for a moment the city has stars under it.' ] },
  { name: 'Glass Cloister', lines: [
    'Down here the light is violet, not teal. It came first, and it has made itself at home.',
    'The abbot kneels with his hands full of it. He has been praying to it since midnight, and he thinks it has begun to answer.',
    'The clock strikes two. In the cloister it sounds like a ring against a glass.',
    'Where the light cools it leaves beads, warm as eggs. A novice fills his sleeves with them, thinks about it, and puts them back.',
    'The walls are turning clear. You can see the next room, and the next, and somebody in the last one looking back.',
    'The brothers leave by the garden, on the tips of their toes. The path has become a window.',
    'The abbot does not turn his head. "Go on," he says. "It is telling me how long."',
    'The child puts her nose to the wall. On the other side another child does the same, a little late.',
    'One pane cracks. Everybody stops breathing, and it holds, and they breathe, and it does not.',
    'The cloister does not break. It goes down whole, lit from inside, and you can watch it go for a very long time.' ] },
  { name: 'Hollow Engine', lines: [
    'The city\'s clock has a keeper. Tonight he is the only man in the capital who is where he should be.',
    'Wheels taller than houses turn in the dark. They ran the cranes, the locks, the bells. There is nothing left up there to run. They turn.',
    'He could stop it. There is a lever for that. He oils the lever.',
    'The floor is tipping, so he sets the pendulum straight again, by a hair. There has never been a wrong hour in his time.',
    'The keeper asks a knight of the guard to hold the great key for a moment. The knight is holding it still.',
    '"What time does it end?" the child asks. The keeper looks at the dial, and at her, and says that it does not say.',
    'He shows her the smallest wheel of all. It weighs as much as a moth, and everything else waits for it.',
    'Between the ticks there is another tick now, from underneath. The keeper takes out his own watch and sets it by that one.',
    'He gives the child the watch. He says it will be right from now on.',
    'The great wheel makes its last turn in empty air. The engine falls still running. As far as anyone knows, it has not lost a minute.' ] },
  { name: 'Heart of the Rift', lines: [
    'Half past two. No bell is left to say so. The child reads it off the watch, out loud, for the two of them.',
    'At the bottom there is no bottom. There is a heart as big as a church, and it beats as if it had run all the way here.',
    'With every beat it throws off a spark. Each spark has a face in it, for as long as you can bear to look.',
    '"It is remembering them," says the lamplighter. "Everyone it can reach. Look how it hurries."',
    'They sit down. It was a long walk, and it is warm here. He breaks the bread in two and gives her the half with the crust.',
    'The lamp is low. He brought oil enough for the whole city, and he has lit the whole city.',
    'The child counts the beats by the watch, one to a second. She does not lose her place.',
    'The lamp goes out. It has been lit since the gate. He pats it, the way you pat a horse.',
    'It is not dark. He looks around for whatever is still shining, and it is her.',
    'There is no city left to fall. The heart looks at the small light a little longer, and lets it go home.' ] },
];
const FIRST = 'The first beat. The sky has not finished opening, and somebody in the square is still saying good night.';
const LAST = 'The last beat of the night. After it, seven years of quiet.';
const START = SUPPLY.map((_, t) => SUPPLY.slice(0, t).reduce((a, b) => a + b, 0));
const two = x => String(x).padStart(2, '0');
/** The clock at a beat: one beat a second from midnight. */
export const timeAt = beat => { const s = beat - 1; return `${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}`; };
/** Which beat of the night a number is. 7,919 shares no factor with 10,000, so no two numbers share a beat and none is left over. FROZEN. */
export const beatOf = (t, n) => (START[t] + n - 1) * 7919 % BEATS + 1;
/** The moment a number is: its beat, the floor that was going down (1 to 10), the place among that floor's ten moments, the clock and one line. */
export function momentAt(t, n) {
  const beat = beatOf(t, n), i = beat - 1, floor = Math.floor(i / PER_FLOOR) + 1, part = Math.floor(i % PER_FLOOR / PER_MOMENT);
  return { beat, floor, part, name: NIGHT[floor - 1].name, time: timeAt(beat), line: beat === 1 ? FIRST : beat === BEATS ? LAST : NIGHT[floor - 1].lines[part] };
}
