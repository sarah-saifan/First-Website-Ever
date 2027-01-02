import clozeImg from '../../../assets/images/atelier_cloze_bench_1798845775878.jpg';
import grammarImg from '../../../assets/images/atelier_grammar_bench_1798845776485.jpg';
import hanziImg from '../../../assets/images/atelier_hanzi_bench_1798845777196.jpg';
import listeningImg from '../../../assets/images/atelier_listening_bench_1798845775192.jpg';
import readingImg from '../../../assets/images/atelier_reading_bench_1798845777519.jpg';
import vocabImg from '../../../assets/images/atelier_vocab_bench_1798845776233.jpg';
import { AtelierId } from './atelierConfig';

export const ATELIER_BENCH_IMAGES: Record<AtelierId, string> = {
  vocab: vocabImg,
  listening: listeningImg,
  reading: readingImg,
  cloze: clozeImg,
  grammar: grammarImg,
  hanzi: hanziImg,
};
