// Elementos da tela
const elHtml = document.documentElement;
const btnMapa = document.getElementById("btn-mapa");
const btnTema = document.getElementById("btn-tema");
const arena = document.getElementById("arena");

const textoVolta = document.getElementById("texto-volta");
const textoErros = document.getElementById("texto-erros");
const textoTempo = document.getElementById("texto-tempo");

const corredorJogador = document.getElementById("corredor-jogador");
const corredorBot = document.getElementById("corredor-bot");

const qteCaixa = document.getElementById("qte-caixa");
const qtePonteiro = document.getElementById("qte-ponteiro");

const caixaEducativa = document.querySelector(".caixa-educativa");
const textoFeedback = document.getElementById("texto-feedback");

const btnPassoEsq = document.getElementById("btn-passo-esq");
const btnPassoDir = document.getElementById("btn-passo-dir");
const btnRespirar = document.getElementById("btn-respirar");

const modalTela = document.getElementById("modal-tela");
const modalTitulo = document.getElementById("modal-titulo");
const modalDescricao = document.getElementById("modal-descricao");
const modalResumo = document.getElementById("modal-resumo");
const btnIniciar = document.getElementById("btn-iniciar");

// Configurações da corrida
const TOTAL_VOLTAS = 5;
const DISTANCIA_VOLTA = 100; // Cada volta vai de 0 a 100 metros virtuais

// Dicas educativas de Educação Física sobre coração, pulmões e músculos
const DICAS_ACERTO = [
  "Boa! Inspirar fundo leva mais oxigênio para os músculos da perna.",
  "Ritmo perfeito! O coração bombeia sangue oxigenado com mais eficiência.",
  "Excelente! Respirar no tempo certo evita a fadiga muscular precoce.",
  "Isso aí! Oxigênio em dia ajuda os músculos a produzirem mais energia.",
  "Fôlego controlado! A frequência cardíaca estabiliza durante o esforço."
];

const DICAS_ERRO = [
  "Perdeu o ritmo! Sem oxigênio suficiente, os músculos cansam e perdem força.",
  "Atenção à respiração! Segurar o ar acelera demais os batimentos e reduz o ritmo.",
  "Exaustão muscular! O excesso de esforço sem oxigênio fez você tropeçar e cair!"
];

// Estado do jogo
let jogoAtivo = false;
let tempoInicio = 0;
let tempoDecorridoMs = 0;
let ultimoQuadro = 0;

let voltaJogador = 1;
let progressoJogador = 0;
let ultimoPasso = ""; // "esq" ou "dir"

let voltaBot = 1;
let progressoBot = 0;

// Controle de fadiga e queda
let errosRespiracao = 0; // 0 = normal, 1 = lento, 2 = muito lento, 3 = queda
let multiplicadorVelocidade = 1.0;
let jogadorCaido = false;
let tempoFimQueda = 0;

// Controle do Quick Time Event (a cada 2 segundos)
let qteAtivo = false;
let cronometroParaQte = 0;
let posicaoPonteiro = 0; // 0 a 100
let direcaoPonteiro = 1;

// Pontuação para o portal escolar
let acertosRespiracao = 0;

// ==========================================
// CONTRATO DE COMUNICAÇÃO COM O PORTAL
// ==========================================
function notificarTamanho() {
  const altura = document.documentElement.scrollHeight;
  window.parent.postMessage({ type: "vrgame:resize", height: altura }, "*");
}

window.addEventListener("load", () => {
  window.parent.postMessage({ type: "vrgame:ready" }, "*");
  notificarTamanho();
});

window.addEventListener("resize", notificarTamanho);

window.addEventListener("message", (evento) => {
  const dados = evento.data;
  if (!dados || typeof dados !== "object") return;

  if (dados.type === "vrgame:theme") {
    const temaRecebido = dados.theme === "dark" || dados.theme === "escuro" ? "escuro" : "claro";
    aplicarTema(temaRecebido);
  }

  if (dados.type === "vrgame:fullscreen") {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }
});

// ==========================================
// TEMA E CENÁRIO (MAPA)
//