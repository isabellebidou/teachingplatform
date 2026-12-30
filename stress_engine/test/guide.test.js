import assert from "node:assert/strict";
import test from "node:test";
import { analyzeAudioStress } from "../index.js";

// The /stress guide (client/src/components/SyllableStress.js) is the reference.
// The first capital vowel marks the stressed syllable.
const ANY = `
  reLAX beGIN aRRIVE deCIDE reTURN preFER exPLAIN diSCUSS
  ENter ANswer FOllow HAppen BOrrow ARgue FOcus ORder LImit TARget OFfer HAppens
  HAPpy EAsy CLEver QUIet BORing MODern BUSy HONest PERfect
  aLONE aLIVE aFRAID aWAKE aSHAMED aMAZING diRECT corRECT comPLETE preCISE poLITE
  hoTEL poLICE COMment
  TAbletop CItizen ENergy POLitics reMEMber deVELop conSIDer reTURNing
  eduCAtion deCIsion revoLUtion ecoNOmic geoGRAphic draMAtic
  aBIlity possiBIlity elecTRIcity
  CHARacter CRIticism LEGendary MECHanism NARrative QUAlity SYMbol IMage POPular
  OPtimism DOCument PARagraph SUMmary GOVernment SUMmarise EMphasise PRObably NEcessary
  eVOLVE beGINning conSIDered deTERmine howEVer maTErialism reSPECT whereAS abSURD
  anTAGonism imPErialism coLONialism conSERvatism aNALysis
  repreSENTative correSPONdence euroPEan introDUCE paraDOXical coloniSAtion
  civiliSAtion imagiNAtion introDUCtion conCLUsion comPARison deSCRIPtion
  repreSENT disaGREE
`;

// Words whose stress depends on the part of speech.
const BY_PART_OF_SPEECH = {
  noun: "REcord PREsent EXport IMport CONtract INcrease",
  verb: "reCORD preSENT exPORT imPORT conTRACT",
};

async function stressedSyllable(marked, partOfSpeech) {
  const word = marked.toLowerCase();
  const result = await analyzeAudioStress({
    expectedText: word,
    audioBase64: emptyWav(),
    elevenLabs: { text: word, words: [] },
    partsOfSpeech: partOfSpeech ? { [word]: partOfSpeech } : undefined,
  });
  const { syllables, expectedStress } = result.words[0];
  const start = syllables.slice(0, expectedStress).join("").length;
  return { start, end: start + syllables[expectedStress].length, syllables, expectedStress };
}

async function mismatches(list, partOfSpeech) {
  const wrong = [];
  for (const marked of list.trim().split(/\s+/)) {
    const { start, end, syllables, expectedStress } = await stressedSyllable(marked, partOfSpeech);
    const vowel = marked.search(/[AEIOUY]/);
    if (vowel < start || vowel >= end) {
      wrong.push(`${marked}: got ${syllables[expectedStress]} of ${syllables.join("-")}`);
    }
  }
  return wrong;
}

test("expected stress follows the guide", async () => {
  assert.deepEqual(await mismatches(ANY), []);
});

for (const [partOfSpeech, list] of Object.entries(BY_PART_OF_SPEECH)) {
  test(`expected stress follows the guide for ${partOfSpeech}s`, async () => {
    assert.deepEqual(await mismatches(list, partOfSpeech), []);
  });
}

function emptyWav() {
  const wav = Buffer.alloc(3244);
  wav.write("RIFF");
  wav.writeUInt32LE(3236, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(16000, 24);
  wav.writeUInt32LE(32000, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(3200, 40);
  return wav.toString("base64");
}
