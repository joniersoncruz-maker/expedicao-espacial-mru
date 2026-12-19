/**
 * Conteúdo pedagógico completo sobre Movimento Retilíneo Uniforme (MRU):
 * - 5 Placas Informativas distribuídas pelo planeta marciano
 * - 3 Estações Práticas Interativas de Esteira Horizontal (bloco + posição inicial + velocidade)
 * - 9 Desafios em NÍVEL ÚNICO dispostos em placas pelo cenário
 * - Referências para o Caderno de Física
 */

export const SIGNS_DATA = [
  {
    id: 'sign-mru-conceito',
    title: 'O que é Movimento Retilíneo Uniforme (MRU)?',
    badge: 'Conceito Fundamental',
    shortLabel: 'Conceito MRU',
    position: { x: 0, z: -7.5 },
    rotationY: 0,
    formula: 'Trajetória reta  •  v = constante  •  a = 0 m/s²',
    summary:
      'No Movimento Retilíneo Uniforme (MRU), o móvel percorre sempre uma trajetória em linha reta mantendo velocidade constante em módulo, direção e sentido.',
    bullets: [
      '<strong>Retilíneo:</strong> o movimento ocorre sempre em linha reta;',
      '<strong>Uniforme:</strong> a velocidade não aumenta nem diminui ao longo do tempo;',
      '<strong>Distâncias iguais em tempos iguais:</strong> a cada 1 segundo o móvel avança exatamente a mesma distância.'
    ],
    example:
      'Se o extraterrestre se desloca a 4 m/s constantes, ele percorre 4 m no 1º segundo, 8 m em 2 s, 12 m em 3 s e assim sucessivamente!'
  },
  {
    id: 'sign-pos-deslocamento',
    title: 'Posição (S), Posição Inicial (S₀) e Deslocamento (ΔS)',
    badge: 'Referencial no Espaço',
    shortLabel: 'S, S₀ e ΔS',
    position: { x: -12, z: -15.5 },
    rotationY: 0.45,
    formula: 'ΔS = S − S₀   (medido em metros, m)',
    summary:
      'Para descrever onde o extraterrestre está em Marte, marcamos posições (S) ao longo da trajetória em relação a uma origem (0 m).',
    bullets: [
      '<strong>S₀ (posição inicial):</strong> onde o móvel se encontra no instante inicial t = 0 s;',
      '<strong>S (posição final):</strong> onde o móvel se encontra após o intervalo de tempo t;',
      '<strong>ΔS (deslocamento):</strong> diferença entre a posição final e a inicial (ΔS = S − S₀).'
    ],
    example:
      'Se o rover sai da posição S₀ = 10 m e chega à posição S = 50 m, seu deslocamento foi ΔS = 50 − 10 = 40 m.'
  },
  {
    id: 'sign-velocidade-inercia',
    title: 'Velocidade Constante e Aceleração Nula',
    badge: 'Fórmula da Velocidade',
    shortLabel: 'Vm = ΔS / Δt',
    position: { x: 14, z: 2.2 },
    rotationY: -0.5,
    formula: 'Vm = ΔS / Δt   |   a = 0 m/s²',
    summary:
      'No MRU, a velocidade instantânea é sempre igual à velocidade média, e como não existe variação de velocidade (Δv = 0), a aceleração é sempre zero.',
    bullets: [
      '<strong>Vm = ΔS / Δt:</strong> razão entre o deslocamento (m) e o intervalo de tempo (s);',
      '<strong>ΔS = v · Δt:</strong> multiplicando velocidade pelo tempo encontramos a distância percorrida;',
      '<strong>Inércia:</strong> na ausência de atrito e forças externas resultantes, um corpo mantém MRU indefinidamente.'
    ],
    example:
      'Uma sonda que percorre 40 m em 10 s mantém velocidade constante de v = 40 / 10 = 4 m/s.'
  },
  {
    id: 'sign-funcao-horaria',
    title: 'Função Horária da Posição no MRU',
    badge: 'Equação Fundamental',
    shortLabel: 'S = S₀ + v · t',
    position: { x: 0, z: 17.5 },
    rotationY: Math.PI,
    formula: 'S = S₀ + v · t',
    summary:
      'A função horária permite prever a posição final (S) de qualquer nave ou explorador em MRU para qualquer instante de tempo (t).',
    bullets: [
      '<strong>S:</strong> posição final do móvel (m);',
      '<strong>S₀:</strong> posição inicial em t = 0 s (m);',
      '<strong>v:</strong> velocidade constante (m/s) — positiva (progressivo) ou negativa (retrógrado);',
      '<strong>t:</strong> intervalo de tempo transcorrido (s).'
    ],
    example:
      'Com S₀ = 20 m e v = 4 m/s, após t = 10 s a posição será S = 20 + 4 · 10 = 60 m.'
  },
  {
    id: 'sign-graficos-encontro',
    title: 'Gráficos S × t e Encontro de Móveis',
    badge: 'Análise Gráfica',
    shortLabel: 'Gráfico S × t',
    position: { x: -16, z: 4.5 },
    rotationY: 1.8,
    formula: 'Reta inclinada  •  Encontro: S_A(t) = S_B(t)',
    summary:
      'O gráfico de posição (S) em função do tempo (t) no MRU é sempre uma linha reta inclinada: o ponto de partida no eixo vertical indica S₀ e a inclinação indica a velocidade v.',
    bullets: [
      '<strong>Reta crescente (v &gt; 0):</strong> movimento progressivo (a posição aumenta com o tempo);',
      '<strong>Reta decrescente (v &lt; 0):</strong> movimento retrógrado (a posição diminui com o tempo);',
      '<strong>Encontro de dois móveis:</strong> ocorre quando ocupam a mesma posição no mesmo instante (S_A = S_B).'
    ],
    example:
      'Se a Nave A tem S_A = 10t e a Nave B tem S_B = 40 + 2t, elas se encontram quando 10t = 40 + 2t ⇒ t = 5 s (em S = 50 m).'
  }
];

export const CONVEYOR_SPEED_OPTIONS = [
  { id: 'lenta', label: 'Lenta', speed: 2, icon: '🐢' },
  { id: 'media', label: 'Média', speed: 4, icon: '🚶' },
  { id: 'rapida', label: 'Rápida', speed: 8, icon: '🚀' }
];

export const CONVEYOR_STATIONS_DATA = [
  {
    id: 'esteira-alfa',
    number: 1,
    name: 'Estação Esteira Alfa',
    shortLabel: 'Esteira 100 m',
    position: { x: -20, z: -10 },
    rotationY: 0.2,
    lengthMeters: 100,
    stepMeters: 10,
    durationSeconds: 10,
    rewardPoints: 100,
    penaltyPoints: 20,
    color: '#06b6d4',
    description:
      'Esta esteira horizontal tem 100 m de comprimento (marcações a cada 10 m) e funciona por exatamente 10 s. Posicione o bloco e escolha a velocidade para chegar exatamente na linha de chegada sem cair!'
  },
  {
    id: 'esteira-beta',
    number: 2,
    name: 'Estação Esteira Beta',
    shortLabel: 'Esteira 60 m',
    position: { x: 20, z: 12 },
    rotationY: -0.4,
    lengthMeters: 60,
    stepMeters: 10,
    durationSeconds: 5,
    rewardPoints: 100,
    penaltyPoints: 20,
    color: '#f59e0b',
    description:
      'Esta esteira horizontal tem 60 m de comprimento (marcações a cada 10 m) e funciona por exatamente 5 s. Calcule S₀ + v · t = 60 m para o bloco parar exatamente no final!'
  },
  {
    id: 'esteira-gama',
    number: 3,
    name: 'Estação Esteira Gama',
    shortLabel: 'Esteira 120 m',
    position: { x: -8, z: 16 },
    rotationY: 0.15,
    lengthMeters: 120,
    stepMeters: 10,
    durationSeconds: 15,
    rewardPoints: 150,
    penaltyPoints: 25,
    color: '#ec4899',
    description:
      'A maior esteira de Marte tem 120 m (marcações a cada 10 m) e opera por exatamente 15 s. Escolha S₀ e a velocidade certa para cruzar exatamente o marco de 120 m sem cair da esteira!'
  }
];

// ==================== 9 DESAFIOS EM NÍVEL ÚNICO (PLACAS PELO PLANETA) ====================
export const CHALLENGES_DATA = [
  {
    id: 'ch-1',
    number: 1,
    badgeLabel: 'Desafio 1 de 9 • Conceito MRU',
    title: 'Placa 1: A Velocidade no MRU',
    position: { x: -14, z: -29 },
    color: '#22c55e',
    points: 100,
    story:
      'Nas dunas do Norte do planeta vermelho, uma placa da expedição descreve o deslocamento de uma sonda em linha reta.',
    givenData: [
      { label: 'Tipo de movimento', value: 'MRU' },
      { label: 'Trajetória', value: 'Linha reta' }
    ],
    question:
      'O que acontece com a velocidade de um objeto ou extraterrestre que se desloca em Movimento Retilíneo Uniforme (MRU)?',
    options: [
      { id: 'a', text: 'Aumenta continuamente a cada segundo.' },
      { id: 'b', text: 'Permanece constante em módulo, direção e sentido.' },
      { id: 'c', text: 'Diminui gradualmente até parar espontaneamente.' },
      { id: 'd', text: 'Varia aleatoriamente conforme a distância.' }
    ],
    correctId: 'b',
    hint: 'Lembre-se: "Retilíneo" significa linha reta e "Uniforme" significa velocidade sempre igual, sem variar.',
    solution: {
      formula: 'v = constante  (em módulo, direção e sentido)',
      steps: [
        'No MRU, a trajetória é retilínea (direção e sentido fixos).',
        'O valor (módulo) da velocidade não aumenta nem diminui ao longo do tempo.',
        'Portanto, o vetor velocidade permanece totalmente constante.'
      ],
      conclusion: 'Em todo MRU, a velocidade permanece constante em módulo, direção e sentido.'
    }
  },
  {
    id: 'ch-2',
    number: 2,
    badgeLabel: 'Desafio 2 de 9 • Aceleração',
    title: 'Placa 2: Valor da Aceleração no MRU',
    position: { x: 0, z: -34 },
    color: '#22c55e',
    points: 100,
    story:
      'No mirante norte de Marte, um sensor científico analisa a aceleração de um veículo espacial em MRU.',
    givenData: [
      { label: 'Variação da velocidade (Δv)', value: '0 m/s' },
      { label: 'Definição', value: 'a = Δv / Δt' }
    ],
    question:
      'Qual é o valor da aceleração (a) em um Movimento Retilíneo Uniforme (MRU)?',
    options: [
      { id: 'a', text: 'a = 9,8 m/s²' },
      { id: 'b', text: 'a = 3,7 m/s²' },
      { id: 'c', text: 'a = 0 m/s²' },
      { id: 'd', text: 'a = 10 m/s²' }
    ],
    correctId: 'c',
    hint: 'A aceleração mede a variação da velocidade (a = Δv / Δt). Se a velocidade é constante, quanto vale Δv?',
    solution: {
      formula: 'a = Δv / Δt',
      steps: [
        'No MRU, a velocidade não varia, logo Δv = 0 m/s.',
        'Substituindo na fórmula: a = 0 / Δt = 0 m/s².'
      ],
      conclusion: 'A aceleração em qualquer MRU é sempre nula: a = 0 m/s².'
    }
  },
  {
    id: 'ch-3',
    number: 3,
    badgeLabel: 'Desafio 3 de 9 • Inércia e Posição',
    title: 'Placa 3: Posição ao Longo do Tempo',
    position: { x: 14, z: -28 },
    color: '#22c55e',
    points: 100,
    story:
      'Perto da Cratera Nordeste, marcadores no solo registram a posição de um explorador espacial em movimento uniforme.',
    givenData: [
      { label: 'Velocidade constante (v)', value: '5 m/s' },
      { label: 'Trajetória', value: 'Retilínea' }
    ],
    question:
      'Se o extraterrestre se desloca em linha reta com velocidade constante de 5 m/s, o que acontece com sua posição ao longo do tempo?',
    options: [
      { id: 'a', text: 'Muda igualmente em intervalos de tempo iguais (avança 5 m a cada 1 s).' },
      { id: 'b', text: 'Permanece fixa no ponto inicial 0 m.' },
      { id: 'c', text: 'Percorre distâncias cada vez maiores a cada segundo.' },
      { id: 'd', text: 'Desacelera até parar após 5 segundos.' }
    ],
    correctId: 'a',
    hint: 'Uma velocidade constante de 5 m/s significa que o deslocamento a cada 1 segundo é sempre exatamente 5 metros.',
    solution: {
      formula: 'ΔS = v · Δt',
      steps: [
        'Em t = 1 s → ΔS = 5 · 1 = 5 m.',
        'Em t = 2 s → ΔS = 5 · 2 = 10 m.',
        'Em t = 3 s → ΔS = 5 · 3 = 15 m.'
      ],
      conclusion: 'Em intervalos de tempo iguais, o móvel percorre sempre distâncias iguais!'
    }
  },
  {
    id: 'ch-4',
    number: 4,
    badgeLabel: 'Desafio 4 de 9 • Velocidade Constante',
    title: 'Placa 4: Calculando a Velocidade',
    position: { x: 28, z: -4 },
    color: '#06b6d4',
    points: 150,
    story:
      'Na encosta do Monte Rubro, uma estação de medição cronometrou o trajeto retilíneo do extraterrestre.',
    givenData: [
      { label: 'Deslocamento (ΔS)', value: '40 m' },
      { label: 'Intervalo de tempo (Δt)', value: '10 s' }
    ],
    question:
      'O extraterrestre percorre 40 metros em 10 segundos, mantendo velocidade constante. Qual é a sua velocidade?',
    options: [
      { id: 'a', text: '2 m/s' },
      { id: 'b', text: '4 m/s' },
      { id: 'c', text: '30 m/s' },
      { id: 'd', text: '400 m/s' }
    ],
    correctId: 'b',
    hint: 'Use a fórmula Vm = ΔS / Δt, dividindo 40 metros por 10 segundos.',
    solution: {
      formula: 'Vm = ΔS / Δt',
      steps: [
        'Identifique os dados: ΔS = 40 m e Δt = 10 s.',
        'Substitua na fórmula: Vm = 40 m / 10 s.',
        'Efetue a divisão: Vm = 4 m/s.'
      ],
      conclusion: 'A velocidade constante do extraterrestre é 4 m/s.'
    }
  },
  {
    id: 'ch-5',
    number: 5,
    badgeLabel: 'Desafio 5 de 9 • Deslocamento',
    title: 'Placa 5: Distância da Nave Espacial',
    position: { x: 31, z: 12 },
    color: '#06b6d4',
    points: 150,
    story:
      'Acima do desfiladeiro leste, uma nave de reconhecimento cruza o céu marciano em linha reta sem alterar sua velocidade.',
    givenData: [
      { label: 'Velocidade constante (v)', value: '8 m/s' },
      { label: 'Intervalo de tempo (Δt)', value: '15 s' }
    ],
    question:
      'Uma nave espacial desloca-se com velocidade constante de 8 m/s. Qual distância ela percorrerá após 15 segundos?',
    options: [
      { id: 'a', text: '23 m' },
      { id: 'b', text: '90 m' },
      { id: 'c', text: '120 m' },
      { id: 'd', text: '150 m' }
    ],
    correctId: 'c',
    hint: 'Isolando a distância na fórmula Vm = ΔS / Δt, obtemos ΔS = v · Δt. Multiplique 8 por 15!',
    solution: {
      formula: 'ΔS = v · Δt',
      steps: [
        'Dados: v = 8 m/s e Δt = 15 s.',
        'Substituindo: ΔS = 8 · 15.',
        'Resultado: ΔS = 120 m.'
      ],
      conclusion: 'Após 15 segundos, a nave espacial terá percorrido 120 m.'
    }
  },
  {
    id: 'ch-6',
    number: 6,
    badgeLabel: 'Desafio 6 de 9 • Posição Final',
    title: 'Placa 6: Posição a Partir de S₀ = 10 m',
    position: { x: 14, z: 28 },
    color: '#06b6d4',
    points: 150,
    story:
      'No posto avançado do Sul, o explorador parte do marco de 10 metros em direção ao horizonte.',
    givenData: [
      { label: 'Posição inicial (S₀)', value: '10 m' },
      { label: 'Velocidade constante (v)', value: '5 m/s' },
      { label: 'Tempo (t)', value: '8 s' }
    ],
    question:
      'O extraterrestre inicia seu movimento na posição 10 metros e desloca-se com velocidade constante de 5 m/s. Qual será sua posição após 8 segundos?',
    options: [
      { id: 'a', text: '40 m' },
      { id: 'b', text: '45 m' },
      { id: 'c', text: '50 m' },
      { id: 'd', text: '85 m' }
    ],
    correctId: 'c',
    hint: 'Use S = S₀ + v · t: primeiro calcule 5 · 8 = 40 m e depois some a posição inicial S₀ = 10 m!',
    solution: {
      formula: 'S = S₀ + v · t',
      steps: [
        'Dados: S₀ = 10 m, v = 5 m/s e t = 8 s.',
        'Substitua na função horária: S = 10 + 5 · 8.',
        'Faça a multiplicação primeiro: S = 10 + 40 = 50 m.'
      ],
      conclusion: 'Após 8 segundos, o extraterrestre estará na posição S = 50 m.'
    }
  },
  {
    id: 'ch-7',
    number: 7,
    badgeLabel: 'Desafio 7 de 9 • Função Horária',
    title: 'Placa 7: Prevendo a Posição com S = S₀ + v·t',
    position: { x: -14, z: 28 },
    color: '#a855f7',
    points: 200,
    story:
      'Na borda da Cratera Sudoeste, um rover autônomo inicia sua rota retilínea a partir da posição 20 metros.',
    givenData: [
      { label: 'Posição inicial (S₀)', value: '20 m' },
      { label: 'Velocidade constante (v)', value: '4 m/s' },
      { label: 'Tempo (t)', value: '10 s' }
    ],
    question:
      'Um extraterrestre encontra-se inicialmente na posição 20 metros e começa a se deslocar com velocidade constante de 4 m/s. Determine sua posição após 10 segundos utilizando a função horária do MRU.',
    options: [
      { id: 'a', text: '40 m' },
      { id: 'b', text: '50 m' },
      { id: 'c', text: '60 m' },
      { id: 'd', text: '80 m' }
    ],
    correctId: 'c',
    hint: 'Substitua S₀ = 20 m, v = 4 m/s e t = 10 s na equação S = S₀ + v · t.',
    solution: {
      formula: 'S = S₀ + v · t',
      steps: [
        'Monte a função horária: S = 20 + 4 · t.',
        'Substitua t = 10 s: S = 20 + 4 · 10.',
        'Calcule: S = 20 + 40 = 60 m.'
      ],
      conclusion: 'No instante t = 10 s, a posição do extraterrestre é S = 60 m.'
    }
  },
  {
    id: 'ch-8',
    number: 8,
    badgeLabel: 'Desafio 8 de 9 • Gráfico S × t',
    title: 'Placa 8: Interpretando o Gráfico S × t',
    position: { x: -30, z: 14 },
    color: '#a855f7',
    points: 200,
    type: 'graph',
    story:
      'O observatório marciano registrou o gráfico de posição S (m) em função do tempo t (s) de uma sonda em MRU.',
    givenData: [
      { label: 'Ponto inicial', value: '(0 s, 10 m)' },
      { label: 'Ponto final', value: '(8 s, 50 m)' }
    ],
    graphConfig: {
      s0: 10,
      v: 5,
      maxT: 8,
      maxS: 50,
      highlightPoints: [
        { t: 0, s: 10 },
        { t: 2, s: 20 },
        { t: 6, s: 40 },
        { t: 8, s: 50 }
      ]
    },
    question:
      'Observando o gráfico S × t acima, qual alternativa apresenta corretamente a posição inicial (S₀), a velocidade constante (v), o sentido e o instante em que a sonda atinge 40 m?',
    options: [
      { id: 'a', text: 'S₀ = 0 m • v = 4 m/s • Retrógrado • t = 8 s' },
      { id: 'b', text: 'S₀ = 10 m • v = 5 m/s • Progressivo • t = 6 s' },
      { id: 'c', text: 'S₀ = 10 m • v = 10 m/s • Progressivo • t = 4 s' },
      { id: 'd', text: 'S₀ = 50 m • v = −5 m/s • Retrógrado • t = 6 s' }
    ],
    correctId: 'b',
    hint: 'Veja onde a reta começa em t = 0 s (esse é S₀). Calcule v = (50 − 10) / (8 − 0). Como a reta sobe, o movimento é progressivo!',
    solution: {
      formula: 'S = S₀ + v · t  ⇒  S = 10 + 5 · t',
      steps: [
        'Posição inicial: em t = 0 s, a reta corta o eixo S em S₀ = 10 m.',
        'Velocidade constante: v = ΔS / Δt = (50 − 10) / (8 − 0) = 40 / 8 = 5 m/s.',
        'Sentido: reta crescente (v > 0) indica movimento Progressivo.',
        'Para S = 40 m: 40 = 10 + 5 · t ⇒ 5t = 30 ⇒ t = 6 s.'
      ],
      conclusion: 'S₀ = 10 m, v = 5 m/s, movimento Progressivo e alcança 40 m em t = 6 s.'
    }
  },
  {
    id: 'ch-9',
    number: 9,
    badgeLabel: 'Desafio 9 de 9 • Encontro de Naves',
    title: 'Placa 9: Encontro de Duas Naves em Marte',
    position: { x: -30, z: -2 },
    color: '#a855f7',
    points: 200,
    story:
      'Na grande pista oeste do planeta vermelho, duas naves deslocam-se em linha reta no mesmo sentido com velocidades constantes.',
    givenData: [
      { label: 'Nave A', value: 'S₀A = 0 m • vA = 10 m/s' },
      { label: 'Nave B', value: 'S₀B = 40 m • vB = 2 m/s' }
    ],
    question:
      'A Nave A parte de S₀A = 0 m com vA = 10 m/s e a Nave B parte de S₀B = 40 m com vB = 2 m/s, no mesmo sentido. Em que instante e em qual posição elas se encontram?',
    options: [
      { id: 'a', text: 'Em t = 4 s, na posição S = 40 m' },
      { id: 'b', text: 'Em t = 5 s, na posição S = 50 m' },
      { id: 'c', text: 'Em t = 8 s, na posição S = 56 m' },
      { id: 'd', text: 'Em t = 10 s, na posição S = 60 m' }
    ],
    correctId: 'b',
    hint: 'Monte SA = 10t e SB = 40 + 2t. No encontro, as posições são iguais: 10t = 40 + 2t!',
    solution: {
      formula: 'S_A(t) = S_B(t)',
      steps: [
        'Função horária da Nave A: S_A = 0 + 10 · t.',
        'Função horária da Nave B: S_B = 40 + 2 · t.',
        'Igualando: 10t = 40 + 2t ⇒ 8t = 40 ⇒ t = 5 s.',
        'Posição do encontro: S = 10 · 5 = 50 m.'
      ],
      conclusion: 'As duas naves se encontram no instante t = 5 s, exatamente na posição S = 50 m!'
    }
  }
];

export const MRU_CHARACTERISTICS = [
  { icon: '➡️', label: 'Trajetória Retilínea', ms: 'Linha reta', kmh: 'Direção fixa' },
  { icon: '⚡', label: 'Velocidade Constante', ms: 'v = constante', kmh: 'Δv = 0 m/s' },
  { icon: '0️⃣', label: 'Aceleração Nula', ms: 'a = 0 m/s²', kmh: 'Sem frear/acelerar' },
  { icon: '📏', label: 'Proporcionalidade', ms: 'ΔS ∝ Δt', kmh: 'Distâncias iguais' }
];
