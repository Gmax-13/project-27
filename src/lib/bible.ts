/** The 73 books of the Catholic Bible: code, chapter count, name. ESG and DAG are Esther and Daniel in their full Catholic form. */
const BOOKS = 'GEN50Genesis,EXO40Exodus,LEV27Leviticus,NUM36Numbers,DEU34Deuteronomy,JOS24Joshua,JDG21Judges,RUT4Ruth,1SA31 1 Samuel,2SA24 2 Samuel,1KI22 1 Kings,2KI25 2 Kings,1CH29 1 Chronicles,2CH36 2 Chronicles,EZR10Ezra,NEH13Nehemiah,TOB14Tobit,JDT16Judith,ESG10Esther,1MA16 1 Maccabees,2MA15 2 Maccabees,JOB42Job,PSA150Psalm,PRO31Proverbs,ECC12Ecclesiastes,SNG8Song of Songs,WIS19Wisdom,SIR51Sirach,ISA66Isaiah,JER52Jeremiah,LAM5Lamentations,BAR6Baruch,EZK48Ezekiel,DAG14Daniel,HOS14Hosea,JOL3Joel,AMO9Amos,OBA1Obadiah,JON4Jonah,MIC7Micah,NAM3Nahum,HAB3Habakkuk,ZEP3Zephaniah,HAG2Haggai,ZEC14Zechariah,MAL4Malachi,MAT28Matthew,MRK16Mark,LUK24Luke,JHN21John,ACT28Acts,ROM16Romans,1CO16 1 Corinthians,2CO13 2 Corinthians,GAL6Galatians,EPH6Ephesians,PHP4Philippians,COL4Colossians,1TH5 1 Thessalonians,2TH3 2 Thessalonians,1TI6 1 Timothy,2TI4 2 Timothy,TIT3Titus,PHM1Philemon,HEB13Hebrews,JAS5James,1PE5 1 Peter,2PE3 2 Peter,1JN5 1 John,2JN1 2 John,3JN1 3 John,JUD1Jude,REV22Revelation'
  .split(',').map(b => { const [, code, count, name] = b.match(/^(...)(\d+) ?(.+)$/)!; return { code, count: Number(count), name } })
export type Ref = [string, number]
export const CHAPTERS: Ref[] = BOOKS.flatMap(b => Array.from({ length: b.count }, (_, i) => [b.code, i + 1] as Ref))
export const isChapter = (r?: Ref) => !!r && BOOKS.some(b => b.code === r[0] && Number.isInteger(r[1]) && r[1] >= 1 && r[1] <= b.count)
export const passage = ([code, n]: Ref) => { const b = BOOKS.find(x => x.code === code)!; return b.count === 1 ? b.name : `${b.name} ${n}` }
/** A random chapter, avoiding ones already read until every chapter has come up. */
export function randomChapter(read: Ref[], rnd = Math.random): Ref {
  const seen = new Set(read.map(String)), left = CHAPTERS.filter(c => !seen.has(String(c))), from = left.length ? left : CHAPTERS
  return from[Math.floor(rnd() * from.length)]
}
