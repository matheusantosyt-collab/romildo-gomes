const menu = document.querySelector('#menu')
const header = document.querySelector('header')
const aberto = () => menu.getAttribute('aria-expanded') === 'true'
const mostrar = estado => menu.setAttribute('aria-expanded', String(estado))
menu.onclick = () => mostrar(!aberto())
header.addEventListener('focusout', evento => {
  if (aberto() && evento.relatedTarget && !header.contains(evento.relatedTarget)) mostrar(false)
})
matchMedia('(min-width:1280px)').addEventListener('change', () => mostrar(false))
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) mostrar(false)
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && aberto()) {
    mostrar(false)
    menu.focus()
  }
})
// Duas distâncias evitam piscar com a oscilação do toque no topo.
function ajustarBarra() {
  if (scrollY <= 5) {
    header.classList.add('no-topo')
    if (aberto()) mostrar(false)
  }
  else if (scrollY >= 44) header.classList.remove('no-topo')
}
ajustarBarra()
window.addEventListener('scroll', ajustarBarra, {passive:true})
window.addEventListener('pageshow', ajustarBarra)
const copiar = document.querySelector('#copiar')
const retorno = document.querySelector('.whatsapp [role=status]')
const rotulo = copiar.querySelector('span')
let restaurar
copiar.onclick = async () => {
  clearTimeout(restaurar)
  try {
    await navigator.clipboard.writeText(document.querySelector('.numero').href.slice(4))
    rotulo.textContent = 'Copiado!'
    copiar.classList.add('copiado')
    retorno.textContent = 'Número copiado.'
  } catch {
    const faixa = document.createRange()
    faixa.selectNodeContents(document.querySelector('.numero'))
    const selecao = window.getSelection()
    selecao.removeAllRanges()
    selecao.addRange(faixa)
    retorno.textContent = 'Use a opção Copiar do dispositivo.'
  }
  restaurar = setTimeout(() => {
    rotulo.textContent = 'Copiar número'
    copiar.classList.remove('copiado')
    retorno.textContent = ''
  }, 3000)
}

const inicio = document.querySelector('#inicio')
const pausa = document.querySelector('#pausa')
const reduzir = matchMedia('(prefers-reduced-motion: reduce)')
// Suspender a sequência não altera a escolha manual de pausa.
const observar = 'IntersectionObserver' in window
let visivel = !observar
let carregando = false
let pronto = false

async function carregarCenas() {
  carregando = true
  const imagens = [...inicio.querySelectorAll('img')]
  for (const imagem of imagens) {
    if (imagem.dataset.src) imagem.src = imagem.dataset.src
    await imagem.decode()
  }
  pronto = true
  configurarCenas()
}

function configurarCenas() {
  const ativo = visivel && !document.hidden
  if (ativo && !reduzir.matches && !carregando) {
    carregarCenas().catch(() => { pausa.hidden = true })
  }
  pausa.hidden = !pronto || reduzir.matches
  inicio.classList.toggle('animado', !pausa.hidden)
  inicio.classList.toggle('suspenso', !ativo)
}

if (observar) {
  new IntersectionObserver(([entrada]) => {
    visivel = entrada.isIntersecting
    configurarCenas()
  }).observe(inicio)
  new IntersectionObserver(([entrada]) => {
    header.classList.toggle('claro', !entrada.isIntersecting)
  }, {rootMargin: '-120px 0px 0px'}).observe(inicio)
}
document.addEventListener('visibilitychange', configurarCenas)
reduzir.addEventListener('change', configurarCenas)
configurarCenas()
pausa.onclick = () => {
  const parado = inicio.classList.toggle('parado')
  pausa.setAttribute('aria-label', parado ? 'Retomar animação' : 'Pausar animação')
  pausa.querySelector('path').setAttribute('d', parado ? 'M6 4L19 12 6 20Z' : 'M8 5v14M16 5v14')
}
const dialogo = document.querySelector('dialog')
const temas = [...document.querySelectorAll('.grid-card')]
for (const tema of temas) {
  tema.addEventListener("pointerenter", e => tema.classList.toggle("toque", e.pointerType === "touch"))
  tema.addEventListener('focus', () => carregarFoto(tema))
  tema.onclick = () => {
    dialogo.querySelector('h2').textContent = tema.querySelector('.titulo-tema').textContent
    dialogo.querySelector('.conteudo').replaceChildren(tema.nextElementSibling.content.cloneNode(true))
    dialogo.showModal()
    dialogo.scrollTop = 0
  }
}
dialogo.querySelector('a').onclick = dialogo.querySelector('.fechar').onclick = () => dialogo.close()
dialogo.addEventListener('click', e => {
  if (e.target !== dialogo) return
  const r = dialogo.getBoundingClientRect()
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialogo.close()
})

// Carregar as fotos na entrada de cada card, inclusive ao navegar por teclado.
function carregarFoto(card) {
  const foto = card.querySelector('img[data-src]')
  if (!foto) return
  foto.src = foto.dataset.src
  foto.removeAttribute('data-src')
}
if (observar) {
  const fotos = new IntersectionObserver(entradas => {
    for (const entrada of entradas) {
      if (!entrada.isIntersecting) continue
      carregarFoto(entrada.target)
      fotos.unobserve(entrada.target)
    }
  }, {rootMargin:'240px 0px'})
  temas.forEach(tema => fotos.observe(tema))
} else temas.forEach(carregarFoto)

// O realce automático só faz sentido quando há um cartão por linha.
const colunaUnica = matchMedia('(max-width:47.999rem)')
let centro
function observarCentro() {
  centro?.disconnect()
  temas.forEach(tema => tema.classList.remove('is-centered'))
  if (!observar || !colunaUnica.matches || reduzir.matches) return
  const margem = Math.max(0, Math.floor(innerHeight / 2) - 1)
  // Delimitar pela própria página mesmo quando ela está em um iframe.
  centro = new IntersectionObserver((entradas, observador) => {
    if (observador !== centro) return
    for (const entrada of entradas) {
      entrada.target.classList.toggle('is-centered', entrada.isIntersecting)
    }
  }, {root: document, rootMargin: '-' + margem + 'px 0px'})
  temas.forEach(tema => centro.observe(tema))
}
observarCentro()
window.addEventListener('resize', observarCentro)
reduzir.addEventListener('change', observarCentro)

const linhaNativa = CSS.supports('animation-timeline:view(block 0px)') &&
  CSS.supports('animation-range:entry 0% entry 65%')

// Sem linha do tempo nativa, manter o progresso e simplificar os movimentos.
if (!linhaNativa) {
  const barra = document.querySelector('.progresso')
  let quadro = 0
  function medirProgresso() {
    quadro = 0
    const altura = document.documentElement.scrollHeight - innerHeight
    const fracao = altura > 0 ? Math.max(0, Math.min(1, scrollY / altura)) : 0
    barra.style.transform = 'scaleX(' + fracao + ')'
  }
  function atualizar() {
    if (!quadro && !reduzir.matches) quadro = requestAnimationFrame(medirProgresso)
  }
  window.addEventListener('scroll', atualizar, {passive:true})
  window.addEventListener('resize', atualizar)
  reduzir.addEventListener('change', atualizar)
  if ('ResizeObserver' in window) new ResizeObserver(atualizar).observe(document.body)
  atualizar()
}

prepararConversa()

// O texto se apresenta uma vez. Nada fica oculto à espera de um evento.
if (observar && Element.prototype.animate) {
  const movimentos = new Map()
  const alvos = document.querySelectorAll([
    '#atuacao h2', '.guia h2', '.guia > p', '.percurso .cenas', '.percurso .perguntas',
    '.bio > *', '.retrato', '.rodape > *', '.fim',
    ...(!linhaNativa ? ['.grid-card'] : [])
  ].join(','))
  const leve = [{opacity:0, translate:'0 18px'}, {opacity:1, translate:'0 0'}]
  const titulo = [
    {clipPath:'inset(0 0 100% 0)', translate:'0 28px'},
    {clipPath:'inset(0 0 -8% 0)', translate:'0 0'}
  ]
  function entrada(alvo) {
    if (alvo.matches('.cenas, .retrato')) {
      const recorte = alvo.matches('.cenas') ? '0 90% 0 0' : '0 0 0 90%'
      return [[{clipPath:'inset(' + recorte + ')'}, {clipPath:'inset(0)'}], 1450, 0]
    }
    if (alvo.matches('#atuacao h2, .guia h2, .nome, .contato-titulo')) {
      return [titulo, 1180, 0]
    }
    if (alvo.matches('.grid-card')) {
      const coluna = temas.indexOf(alvo) % (innerWidth >= 1024 ? 3 : 2)
      return [leve, 920, colunaUnica.matches ? 0 : coluna * 115]
    }
    return [leve, 980, alvo.matches('.guia > p, .registro, .whatsapp') ? 75 : 0]
  }

  // Saltos de âncora, foco e rolagem para cima não devem atrasar a leitura.
  const entradas = new IntersectionObserver(itens => {
    for (const item of itens) {
      const alvo = item.target
      if (!item.isIntersecting || item.intersectionRatio < .05) continue
      entradas.unobserve(alvo)
      if (reduzir.matches || alvo.matches(':focus-within') ||
          item.boundingClientRect.top < innerHeight * .35) continue
      const [quadros, duration, delay] = entrada(alvo)
      const animacao = alvo.animate(quadros, {
        duration, delay, easing:'cubic-bezier(.22,.58,.28,1)', fill:'backwards'
      })
      movimentos.set(alvo, animacao)
      animacao.onfinish = animacao.oncancel = () => movimentos.delete(alvo)
    }
  }, {root:document, threshold:.05})
  alvos.forEach(alvo => entradas.observe(alvo))
  reduzir.addEventListener('change', () => {
    if (reduzir.matches) movimentos.forEach(animacao => animacao.cancel())
  })
  document.addEventListener('focusin', evento => {
    movimentos.forEach((animacao, alvo) => {
      if (alvo.contains(evento.target) || evento.target.contains(alvo)) animacao.cancel()
    })
  })
}

// A assinatura mantém a composição do SVG e reaparece ao revisitar o rodapé.
if (observar) {
  const marca = document.querySelector('.assinatura')
  new IntersectionObserver(([item]) => {
    if (!item.isIntersecting) marca.classList.remove('desenhar')
    else if (item.intersectionRatio >= .22) marca.classList.add('desenhar')
  }, {root: document, threshold:[0,.22]}).observe(marca)
}

const chaveTema = document.querySelector('.theme-switch__checkbox')
chaveTema.checked = document.documentElement.dataset.tema === 'escuro'
chaveTema.addEventListener('change', () => {
  const tema = chaveTema.checked ? 'escuro' : 'claro'
  document.documentElement.dataset.tema = tema
  try { localStorage.setItem('rg-tema', tema) } catch {}
})

// A abertura depende somente da primeira imagem, com limite de espera no HTML.
const revelar = () => document.documentElement.classList.remove('carregando')
const interagir = () => {
  revelar()
  window.removeEventListener('pointerdown', interagir)
  window.removeEventListener('keydown', interagir)
  window.removeEventListener('scroll', interagir)
}
if (!document.documentElement.classList.contains('carregando')) revelar()
else {
  window.addEventListener('pointerdown', interagir, {passive:true})
  window.addEventListener('keydown', interagir)
  window.addEventListener('scroll', interagir, {passive:true})
  Promise.allSettled([
  inicio.querySelector('img').decode(),
  new Promise(resolve => setTimeout(resolve, 1560))
  ]).then(interagir)
}

// A altura da seção reserva quatro trechos. Sem capturar roda, toque ou Page Down.
function prepararConversa() {
  const secao = document.querySelector('#atendimento')
  const painel = secao.querySelector('.conversa')
  const guia = painel.querySelector('.guia')
  const lista = guia.querySelector('.perguntas')
  const etapas = [...lista.querySelectorAll('.etapa')]
  const botoes = etapas.map(item => item.querySelector('button'))
  const respostas = etapas.map(item => item.querySelector('.resposta'))
  const fotos = [...painel.querySelectorAll('figure')]
  const impressao = matchMedia('print')
  let distancia = 0
  let topo = 0
  let atual = -1
  let quadro = 0
  let anterior = -1

  function selecionar(indice) {
    if (indice === atual) return
    atual = indice
    etapas.forEach((etapa,i) => {
      const ativa = i === indice
      if (!ativa && respostas[i].contains(document.activeElement)) {
        botoes[i].focus({preventScroll:true})
      }
      etapa.classList.toggle('atual', ativa)
      etapa.classList.toggle('concluida', i < indice)
      botoes[i].disabled = false
      botoes[i].setAttribute('aria-expanded', String(ativa))
      respostas[i].inert = !ativa
      fotos[i].classList.toggle('ativa', ativa)
    })
  }

  function acompanhar() {
    quadro = 0
    if (!distancia) return
    const trecho = (topo - secao.getBoundingClientRect().top) / distancia
    const avanco = Math.max(0, Math.min(etapas.length - 1, trecho * etapas.length))
    if (anterior === avanco) return
    anterior = avanco
    lista.style.setProperty('--avanco', avanco.toFixed(4))
    selecionar(Math.floor(avanco))
  }

  function agendar() {
    if (distancia && !quadro) quadro = requestAnimationFrame(acompanhar)
  }

  function mostrarTudo() {
    distancia = 0
    atual = -1
    secao.classList.remove('percurso')
    botoes.forEach((botao,i) => {
      etapas[i].classList.remove('atual', 'concluida')
      fotos[i].classList.remove('ativa')
      botao.disabled = true
      botao.removeAttribute('aria-expanded')
      respostas[i].inert = false
    })
  }

  function dimensionar() {
    anterior = -1
    if (reduzir.matches || impressao.matches || !CSS.supports('height:100svh') ||
        !('inert' in HTMLElement.prototype)) {
      mostrarTudo()
      return
    }
    // Reservar a resposta mais alta impede que a página pule a cada troca.
    secao.classList.add('percurso')
    const espaco = painel.clientHeight
    const cabecalho = lista.offsetTop - guia.offsetTop
    const perguntas = botoes.reduce((h, botao) => h + botao.offsetHeight, 0)
    const maior = Math.max(...respostas.map(el => el.querySelector('p').offsetHeight))
    const leitura = cabecalho + perguntas + maior + 4
    const estilo = getComputedStyle(painel)
    const foto = espaco - leitura - (parseFloat(estilo.rowGap) || 0)
    const empilhado = estilo.getPropertyValue('--empilhado').trim() === '1'
    if (espaco < leitura || (empilhado && foto < Math.max(112, painel.clientWidth * .3))) {
      mostrarTudo()
      return
    }
    topo = parseFloat(estilo.top)
    distancia = secao.offsetHeight - espaco
    painel.style.setProperty('--leitura', leitura + 'px')
    painel.style.setProperty('--foto', Math.min(foto, painel.clientWidth * .69, 350) + 'px')
    acompanhar()
  }

  function irPara(indice) {
    if (!distancia) return
    const inicio = scrollY + secao.getBoundingClientRect().top - topo
    // Ir direto ao destino evita abrir perguntas intermediárias ao escolher a última.
    const posicao = inicio + distancia * (indice + .08) / etapas.length
    window.scrollTo({top:posicao,behavior:'instant'})
    acompanhar()
  }

  botoes.forEach((botao,i) => {
    botao.addEventListener('click', () => {
      if (i !== atual) irPara(i)
    })
    botao.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      const destinos = {ArrowDown:i+1, ArrowUp:i-1, Home:0, End:etapas.length-1}
      const alvo = destinos[event.key]
      if (!botoes[alvo]) return
      event.preventDefault()
      botoes[alvo].focus({preventScroll:true})
      irPara(alvo)
    })
  })
  window.addEventListener('scroll', agendar, {passive:true})
  window.addEventListener('resize', dimensionar)
  window.addEventListener('pageshow', dimensionar)
  reduzir.addEventListener('change', dimensionar)
  impressao.addEventListener('change', dimensionar)
  dimensionar()
  document.fonts.ready.then(dimensionar)
}
