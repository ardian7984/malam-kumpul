import { icon } from "../utils.js";
import { mountHeadsUp } from "./heads-up.js";
import { mountTebakKata } from "./tebak-kata.js";
import { mountTwentyQuestions } from "./twenty-questions.js";
import { mountStoryChain } from "./story-chain.js";
import { mountBingo } from "./bingo.js";
import { mountTebakSuara } from "./tebak-suara.js";
import { mountTasteAroma } from "./tebak-rasa-aroma.js";
import { mountSusunMenara } from "./susun-menara.js";
import { mountEstafetSendok } from "./estafet-sendok.js";
import { mountTebakHargaBerat } from "./tebak-harga-berat.js";
import { mountBolaKertas } from "./bola-kertas.js";
import { mountSiapaPaling } from "./siapa-paling.js";
import { mountTebakFotoJadul } from "./tebak-foto-jadul.js";
import { mountBenarHoaks } from "./benar-hoaks.js";
import { mountLengkapiKalimat } from "./lengkapi-kalimat.js";
import { mountTebakIntroLagu } from "./tebak-intro-lagu.js";
import { mountZoomFoto } from "./zoom-foto.js";
import { mountAZKategori } from "./a-z-kategori.js";
import { mountFreezeDance } from "./freeze-dance.js";

const MOUNTS = {
  "heads-up": mountHeadsUp,
  "tebak-kata": mountTebakKata,
  "twenty-questions": mountTwentyQuestions,
  "story-chain": mountStoryChain,
  bingo: mountBingo,
  "tebak-suara": mountTebakSuara,
  "tebak-rasa-aroma": mountTasteAroma,
  "susun-menara": mountSusunMenara,
  "estafet-sendok": mountEstafetSendok,
  "tebak-harga-berat": mountTebakHargaBerat,
  "bola-kertas": mountBolaKertas,
  "siapa-paling": mountSiapaPaling,
  "tebak-foto-jadul": mountTebakFotoJadul,
  "benar-hoaks": mountBenarHoaks,
  "lengkapi-kalimat": mountLengkapiKalimat,
  "tebak-intro-lagu": mountTebakIntroLagu,
  "zoom-foto": mountZoomFoto,
  "a-z-kategori": mountAZKategori,
  "freeze-dance": mountFreezeDance,
};

export function mountGame(gameId, view, ctx) {
  const mount = MOUNTS[gameId];
  if (!mount) {
    view.innerHTML = `
      <div class="game-page page--plain">
        <div class="empty-state" style="margin-top: 14vh">
          <span class="game-icon">${icon("catalog", 25)}</span>
          <h3>Permainan tidak ditemukan</h3>
          <p>Alamat permainan ini tidak dikenal. Kembali ke katalog untuk memilih permainan lain.</p>
          <a class="btn btn-primary" href="#/catalog">${icon("catalog", 18)} Kembali ke katalog</a>
        </div>
      </div>
    `;
    return () => {};
  }
  return mount(view, ctx);
}
