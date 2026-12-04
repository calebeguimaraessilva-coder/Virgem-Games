// Espera a página carregar completamente antes de conectar os botões
document.addEventListener("DOMContentLoaded", () => {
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
  const DISTANCIA_VOLTA = 100;

  // Dicas educativas de Educação Física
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
  let ultimoPasso = "";

  let voltaBot = 1;
  let progressoBot = 0;

  // Controle de fadiga e queda
  let errosRespiracao = 0;
  let multiplicadorVelocidade = 1.0;
  let jogadorCaido = false;
  let tempoFimQueda = 0;

  // Controle do Quick Time Event (a cada 2 segundos)
  let qteAtivo = false;
  let cronometroParaQte = 0;
  let posicaoPonteiro = 0;
  let direcaoPonteiro = 1;

  // Pontuação para o portal escolar
  let acertosRespiracao = 0;

  // ==========================================
  // CONTRATO DE COMUNICAÇÃO COM O PORTAL
  // ==========================================
  function enviarMensagemPortal(mensagem) {
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage(mensagem, "*");
      }
    } catch (erro) {
      // Ignora erro caso esteja rodando localmente sem portal
    }
  }

  function notificarTamanho() {
    const altura = document.documentElement.scrollHeight;
    enviarMensagemPortal({ type: "vrgame:resize", height: altura });
  }

  enviarMensagemPortal({ type: "vrgame:ready" });
  notificarTamanho();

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
  // ==========================================
  function aplicarTema(tema) {
    elHtml.setAttribute("data-theme", tema);
    btnTema.textContent = tema === "escuro" ? "Tema Claro" : "Tema Escuro";
  }

  btnTema.addEventListener("click", () => {
    const atual = elHtml.getAttribute("data-theme");
    aplicarTema(atual === "claro" ? "escuro" : "claro");
  });

  btnMapa.addEventListener("click", () => {
    const mapaAtual = arena.getAttribute("data-mapa");
    const proximoMapa = mapaAtual === "pista" ? "parque" : "pista";
    arena.setAttribute("data-mapa", proximoMapa);
    btnMapa.textContent = proximoMapa === "pista" ? "Mapa: Pista" : "Mapa: Parque";
  });

  // ==========================================
  // FEEDBACK EDUCATIVO
  // ==========================================
  function mostrarFeedback(texto, tipo) {
    textoFeedback.textContent = texto;
    caixaEducativa.classList.remove("acerto", "erro");
    if (tipo === "acerto") caixaEducativa.classList.add("acerto");
    if (tipo === "erro") caixaEducativa.classList.add("erro");
  }

  // ==========================================
  // MECÂNICA DE CORRIDA (PASSOS)
  // ==========================================
  function darPasso(lado) {
    if (!jogoAtivo || jogadorCaido) return;

    let avanco = 0;
    if (ultimoPasso !== lado) {
      avanco = 4.2 * multiplicadorVelocidade;
      ultimoPasso = lado;
    } else {
      avanco = 0.8 * multiplicadorVelocidade;
    }

    progressoJogador += avanco;

    if (progressoJogador >= DISTANCIA_VOLTA) {
      if (voltaJogador < TOTAL_VOLTAS) {
        voltaJogador++;
        progressoJogador -= DISTANCIA_VOLTA;
        textoVolta.textContent = `${voltaJogador} / ${TOTAL_VOLTAS}`;
      } else {
        progressoJogador = DISTANCIA_VOLTA;
        encerrarJogo(true);
      }
    }
  }

  // ==========================================
  // MECÂNICA DE RESPIRAÇÃO (QTE A CADA 2 SEGUNDOS)
  // ==========================================
  function iniciarQte() {
    qteAtivo = true;
    posicaoPonteiro = 0;
    direcaoPonteiro = 1;
    qtePonteiro.style.left = "0%";
    qteCaixa.classList.remove("oculto");
  }

  function finalizarQte(acertou) {
    qteAtivo = false;
    cronometroParaQte = 0;
    qteCaixa.classList.add("oculto");

    if (acertou) {
      acertosRespiracao++;
      if (errosRespiracao > 0) {
        errosRespiracao--;
        atualizarPenalidade();
      }
      progressoJogador += 5;
      const dica = DICAS_ACERTO[Math.floor(Math.random() * DICAS_ACERTO.length)];
      mostrarFeedback(dica, "acerto");
    } else {
      errosRespiracao++;
      atualizarPenalidade();
    }
  }

  function atualizarPenalidade() {
    textoErros.textContent = `${errosRespiracao} / 3`;

    if (errosRespiracao === 0) {
      multiplicadorVelocidade = 1.0;
    } else if (errosRespiracao === 1) {
      multiplicadorVelocidade = 0.72;
      mostrarFeedback(DICAS_ERRO[0], "erro");
    } else if (errosRespiracao === 2) {
      multiplicadorVelocidade = 0.48;
      mostrarFeedback(DICAS_ERRO[1], "erro");
    } else if (errosRespiracao >= 3) {
      jogadorCaido = true;
      tempoFimQueda = performance.now() + 1800;
      corredorJogador.classList.add("caido");
      mostrarFeedback(DICAS_ERRO[2], "erro");
    }
  }

  function tentarRespirar() {
    if (!jogoAtivo || jogadorCaido) return;

    if (!qteAtivo) {
      errosRespiracao++;
      atualizarPenalidade();
      return;
    }

    const acertou = posicaoPonteiro >= 38 && posicaoPonteiro <= 62;
    finalizarQte(acertou);
  }

  // ==========================================
  // CONTROLES DE TECLADO E TOQUE
  // ==========================================
  window.addEventListener("keydown", (evento) => {
    if (evento.repeat) return;

    const tecla = evento.key.toLowerCase();

    if (tecla === "a" || tecla === "l") {
      darPasso("esq");
    } else if (tecla === "s" || tecla === "k") {
      darPasso("dir");
    } else if (evento.code === "Space") {
      evento.preventDefault();
      tentarRespirar();
    }
  });

  btnPassoEsq.addEventListener("click", () => darPasso("esq"));
  btnPassoDir.addEventListener("click", () => darPasso("dir"));
  btnRespirar.addEventListener("click", () => tentarRespirar());

  // ==========================================
  // LOOP PRINCIPAL DA CORRIDA
  // ==========================================
  function atualizarJogo(agora) {
    if (!jogoAtivo) return;

    const deltaSegundos = (agora - ultimoQuadro) / 1000;
    ultimoQuadro = agora;

    tempoDecorridoMs = agora - tempoInicio;
    textoTempo.textContent = `${(tempoDecorridoMs / 1000).toFixed(1)}s`;

    if (jogadorCaido && agora >= tempoFimQueda) {
      jogadorCaido = false;
      errosRespiracao = 1;
      multiplicadorVelocidade = 0.72;
      textoErros.textContent = `${errosRespiracao} / 3`;
      corredorJogador.classList.remove("caido");
      mostrarFeedback("Você levantou! Mantenha o ritmo da respiração para recuperar.", "acerto");
    }

    const velocidadeBot = 17 + voltaBot * 1.4;
    progressoBot += velocidadeBot * deltaSegundos;

    if (progressoBot >= DISTANCIA_VOLTA) {
      if (voltaBot < TOTAL_VOLTAS) {
        voltaBot++;
        progressoBot -= DISTANCIA_VOLTA;
      } else {
        progressoBot = DISTANCIA_VOLTA;
        encerrarJogo(false);
        return;
      }
    }

    if (!qteAtivo && !jogadorCaido) {
      cronometroParaQte += deltaSegundos;
      if (cronometroParaQte >= 2.0) {
        iniciarQte();
      }
    } else if (qteAtivo) {
      const velocidadePonteiro = 95 + voltaJogador * 12;
      posicaoPonteiro += velocidadePonteiro * direcaoPonteiro * deltaSegundos;

      if (posicaoPonteiro >= 100) {
        posicaoPonteiro = 100;
        direcaoPonteiro = -1;
      } else if (posicaoPonteiro <= 0) {
        finalizarQte(false);
      }

      qtePonteiro.style.left = `${posicaoPonteiro}%`;
    }

    const larguraUtil = arena.clientWidth - 76;
    const posXJogador = 16 + (progressoJogador / DISTANCIA_VOLTA) * larguraUtil;
    const posXBot = 16 + (progressoBot / DISTANCIA_VOLTA) * larguraUtil;

    corredorJogador.style.left = `${posXJogador}px`;
    corredorBot.style.left = `${posXBot}px`;

    requestAnimationFrame(atualizarJogo);
  }

  // ==========================================
  // INICIAR E ENCERRAR PARTIDA
  // ==========================================
  function iniciarJogo() {
    voltaJogador = 1;
    progressoJogador = 0;
    ultimoPasso = "";

    voltaBot = 1;
    progressoBot = 0;

    errosRespiracao = 0;
    multiplicadorVelocidade = 1.0;
    jogadorCaido = false;
    acertosRespiracao = 0;

    qteAtivo = false;
    cronometroParaQte = 0;
    qteCaixa.classList.add("oculto");
    corredorJogador.classList.remove("caido");

    textoVolta.textContent = `1 / ${TOTAL_VOLTAS}`;
    textoErros.textContent = `0 / 3`;
    textoTempo.textContent = "0.0s";
    mostrarFeedback("Corra alternando A/S (ou L/K) e prepare-se para respirar com ESPAÇO!", "");

    modalTela.classList.add("oculto");
    jogoAtivo = true;
    tempoInicio = performance.now();
    ultimoQuadro = tempoInicio;

    notificarTamanho();
    requestAnimationFrame(atualizarJogo);
  }

  function encerrarJogo(jogadorVenceu) {
    jogoAtivo = false;
    qteCaixa.classList.add("oculto");

    const segundosFinais = (tempoDecorridoMs / 1000).toFixed(1);
    const pontos = jogadorVenceu ? 100 + acertosRespiracao * 10 : acertosRespiracao * 10;
    const maximo = 200;

    modalTitulo.textContent = jogadorVenceu ? "Vitória na Pista!" : "O Bot Chegou Primeiro!";
    modalDescricao.textContent = jogadorVenceu
      ? "Você controlou bem sua respiração, manteve os músculos oxigenados e venceu as 5 voltas!"
      : "O cansaço e a perda de ritmo respiratório atrasaram seus passos. Tente manter o foco no ESPAÇO!";

    modalResumo.innerHTML = `
      <strong>Tempo total:</strong> ${segundosFinais}s<br>
      <strong>Respirações certas:</strong> ${acertosRespiracao}<br>
      <strong>Pontuação:</strong> ${pontos} / ${maximo}
    `;
    modalResumo.classList.remove("oculto");
    btnIniciar.textContent = "Correr Novamente";
    modalTela.classList.remove("oculto");

    enviarMensagemPortal({
      type: "vrgame:finish",
      score: pontos,
      maxScore: maximo,
      timeMs: Math.round(tempoDecorridoMs),
      detail: { jogo: "infinity-stamina" }
    });

    notificarTamanho();
  }

  btnIniciar.addEventListener("click", iniciarJogo);
});