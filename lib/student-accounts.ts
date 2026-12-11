import "server-only";
import { randomInt } from "node:crypto";

// Short, common, unambiguous words so students can type a password off a
// printed slip. Two words plus four digits from a CSPRNG (about 28 bits),
// which is adequate with Supabase's sign-in rate limits for accounts that
// only open study materials; coaches can reset any password at any time.
const WORDS = (
  "acorn amber anchor apple arrow aspen badge bagel basil beach beacon berry " +
  "birch bison blaze bloom bluff bonus brave breeze brick brook cabin cactus " +
  "camel candle canoe canyon cedar chalk cherry cider civic clover cobalt comet " +
  "coral cotton cove crane crisp daisy delta denim dune eagle echo elm ember " +
  "fable falcon fern fiddle field flint forest fossil fox frost gable garnet " +
  "gecko ginger glacier globe granite grove harbor hazel heron honey husky " +
  "igloo iris island ivory jade jasper jelly jungle kayak kettle kiwi koala " +
  "lagoon lantern larch lemon lilac linen lotus lunar maple marble meadow " +
  "melon mesa mint moose mosaic nectar noble nova oasis ocean olive onyx orbit " +
  "otter oxbow paddle panda pepper pebble pecan pine piano pixel planet plaza " +
  "plume polar pony prairie quartz quill radar raven reef ridge river robin " +
  "rocket rover saddle sage salmon satin scout shell sierra silver sketch " +
  "slate sparrow spruce summit sunny swift tango thistle thunder tiger timber " +
  "topaz tulip tundra velvet violet walnut willow window winter yarrow zebra zephyr"
).split(" ");

export function generateStudentPassword(): string {
  const w = () => WORDS[randomInt(WORDS.length)];
  return `${w()}-${w()}-${randomInt(1000, 10000)}`;
}

function lettersOnly(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

// "Maria G." at school slug "lincoln-high" -> "lincoln-mariag".
// Usernames are global (one sign-in page for every school), so the school
// part keeps different schools' "mariag" apart; callers add a number when
// the base is already taken.
export function baseUsername(displayName: string, schoolSlug: string): string {
  const school = lettersOnly(schoolSlug.split("-")[0] ?? "").slice(0, 10) || "school";
  const words = displayName.trim().split(/\s+/).map(lettersOnly).filter(Boolean);
  const first = (words[0] ?? "student").slice(0, 12);
  const lastInitial = words.length > 1 ? words[words.length - 1].slice(0, 1) : "";
  return `${school}-${first}${lastInitial}`.slice(0, 28);
}

// Parses the coach's pasted list: one student per line, optional grade after
// a comma or tab ("Maria G, 11").
export function parseStudentLines(
  text: string,
): { displayName: string; grade: string | null }[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [name, grade] = line.split(/[,\t]/).map((s) => s.trim());
      return {
        displayName: (name ?? "").slice(0, 60),
        grade: grade ? grade.slice(0, 20) : null,
      };
    })
    .filter((s) => s.displayName.length > 0);
}
