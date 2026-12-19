(function () {
  window.MRUGame = window.MRUGame || {};

  // Layout coordinates of the 4 straight corridors radiating from the central Hub (0, 0, 0):
  // - Level 1 (Corredor Alfa): along -Z (from z = -12 to z = -62, representing 0 m to 50 m)
  // - Level 2 (Corredor Beta): along +X (from x = +12 to x = +62, representing 0 m to 50 m)
  // - Level 3 (Corredor Gama): along +Z (from z = +12 to z = +62, representing 0 m to 50 m)
  // - Space Lab (Laboratório Espacial): along -X (from x = -12 to x = -72, representing 0 m to 60 m)

  const CORRIDORS = [
    {
      id: 'level1',
      name: 'Corredor Alfa — Nível 1 (Fundamentos do MRU)',
      shortName: 'Corredor Alfa (Nível 1)',
      color: 0x34f5a5,
      cssColor: '#34f5a5',
      origin: { x: 0, y: 0, z: -12 },
      dir: { x: 0, y: 0, z: -1 },
      length: 50,
      width: 9,
      spawnPos: { x: 0, y: 1.5, z: -8 },
      spawnYaw: Math.PI
    },
    {
      id: 'level2',
      name: 'Corredor Beta — Nível 2 (Velocidade e Deslocamento)',
      shortName: 'Corredor Beta (Nível 2)',
      color: 0xd06bff,
      cssColor: '#d06bff',
      origin: { x: 12, y: 0, z: 0 },
      dir: { x: 1, y: 0, z: 0 },
      length: 50,
      width: 9,
      spawnPos: { x: 8, y: 1.5, z: 0 },
      spawnYaw: Math.PI / 2
    },
    {
      id: 'level3',
      name: 'Corredor Gama — Nível 3 (Função Horária e Gráficos)',
      shortName: 'Corredor Gama (Nível 3)',
      color: 0xffcb47,
      cssColor: '#ffcb47',
      origin: { x: 0, y: 0, z: 12 },
      dir: { x: 0, y: 0, z: 1 },
      length: 50,
      width: 9,
      spawnPos: { x: 0, y: 1.5, z: 8 },
      spawnYaw: 0
    },
    {
      id: 'lab',
      name: 'Laboratório Espacial — Pista Dupla de Simulação (0 a 60 m)',
      shortName: 'Laboratório Espacial',
      color: 0x38f3ff,
      cssColor: '#38f3ff',
      origin: { x: -12, y: 0, z: 0 },
      dir: { x: -1, y: 0, z: 0 },
      length: 60,
      width: 12,
      spawnPos: { x: -8, y: 1.5, z: 0 },
      spawnYaw: -Math.PI / 2
    }
  ];

  const PLAQUES = [
    {
      id: 'p_hub_ideal',
      badge: 'ESTAÇÃO CENTRAL',
      title: 'Bem-vindo ao Planeta MRU-Zero!',
      pos: { x: 0, y: 1.5, z: -5.5 },
      color: 0x38f3ff,
      body: 'Este planeta possui condições físicas ideais: <strong>não há gravidade nem forças de atrito</strong>. Quando você recebe um impulso inicial, desliza para sempre em linha reta com velocidade constante, a menos que uma <strong>força externa</strong> atue sobre você!',
      formula: 'Sem atrito e sem gravidade ⇒ v = constante'
    },
    {
      id: 'p_l1_mru',
      badge: 'PLACA INFORMATIVA • NÍVEL 1',
      title: 'O que é Movimento Retilíneo Uniforme?',
      pos: { x: -3.8, y: 1.5, z: -18 },
      color: 0x34f5a5,
      body: 'No <strong>MRU</strong>, o móvel se desloca em <strong>trajetória retilínea</strong> (linha reta) com <strong>velocidade constante</strong> em módulo, direção e sentido. Em intervalos de tempo iguais, ele percorre sempre distâncias iguais.',
      formula: 'Trajetória reta • v = constante • a = 0 m/s²'
    },
    {
      id: 'p_l1_inertia',
      badge: 'ESTAÇÃO DE PESQUISA • NÍVEL 1',
      title: 'Inércia e Força Externa',
      pos: { x: 3.8, y: 1.5, z: -38 },
      color: 0x34f5a5,
      body: 'Pela <strong>1ª Lei de Newton (Inércia)</strong>, nenhum corpo precisa de propulsão contínua para manter velocidade constante. No nosso planeta, os propulsores só ligam no instante do impulso inicial. Para parar ou mudar de direção, é indispensável aplicar uma <strong>Força Externa</strong>.',
      formula: 'F_resultante = 0 ⇒ MRU contínuo (ou repouso)'
    },
    {
      id: 'p_l2_pos',
      badge: 'PLACA INFORMATIVA • NÍVEL 2',
      title: 'Posição (S) e Deslocamento (ΔS)',
      pos: { x: 18, y: 1.5, z: -3.8 },
      color: 0xd06bff,
      body: 'A <strong>posição (S)</strong> indica onde o extraterrestre está em relação à origem (0 m) do corredor. O <strong>deslocamento (ΔS)</strong> é a variação entre a posição final e a posição inicial: <strong>ΔS = S − S₀</strong>.',
      formula: 'ΔS = S − S₀   (medido em metros, m)'
    },
    {
      id: 'p_l2_vel',
      badge: 'ESTAÇÃO DE MONITORAMENTO • NÍVEL 2',
      title: 'Velocidade Média no MRU',
      pos: { x: 38, y: 1.5, z: 3.8 },
      color: 0xd06bff,
      body: 'A velocidade mede quanto a posição muda a cada segundo. No MRU, a velocidade instantânea é sempre igual à velocidade média. Se v = 5 m/s, o extraterrestre avança exatamente 5 metros a cada 1 segundo!',
      formula: 'Vm = ΔS / Δt   (medida em m/s)'
    },
    {
      id: 'p_l3_func',
      badge: 'PLACA INFORMATIVA • NÍVEL 3',
      title: 'Função Horária da Posição',
      pos: { x: -3.8, y: 1.5, z: 20 },
      color: 0xffcb47,
      body: 'A <strong>função horária do MRU</strong> permite prever a posição <em>S</em> em qualquer instante <em>t</em> conhecendo a posição inicial <em>S₀</em> e a velocidade constante <em>v</em>.',
      formula: 'S = S₀ + v · t'
    },
    {
      id: 'p_l3_graph',
      badge: 'ESTAÇÃO GRÁFICA • NÍVEL 3',
      title: 'Gráficos S × t e Sentido do Movimento',
      pos: { x: 3.8, y: 1.5, z: 42 },
      color: 0xffcb47,
      body: 'O gráfico de posição (S) em função do tempo (t) no MRU é sempre uma <strong>linha reta inclinada</strong>. O ponto onde a reta corta o eixo vertical é <strong>S₀</strong>. Reta crescente indica <strong>movimento progressivo (v &gt; 0)</strong>; reta decrescente indica <strong>movimento retrógrado (v &lt; 0)</strong>.',
      formula: 'Inclinação da reta = ΔS / Δt = v'
    },
    {
      id: 'p_lab_intro',
      badge: 'LABORATÓRIO ESPACIAL',
      title: 'Experimentação e Comparação de MRU',
      pos: { x: -17, y: 1.5, z: -4.5 },
      color: 0x38f3ff,
      body: 'Bem-vindo ao <strong>Laboratório Espacial</strong>! Aqui você pode lançar duas naves com velocidades diferentes, observar os sensores a cada 10 m, registrar a tabela automática de dados e acompanhar a construção do gráfico S × t em tempo real.',
      formula: 'Abra o botão "🔬 Laboratório" para experimentar!'
    }
  ];

  const CHALLENGES = [
    // ======================== NÍVEL 1 ========================
    {
      id: 'n1_q1',
      level: 1,
      isSpecial: false,
      levelLabel: 'NÍVEL 1 • CONHECENDO O MRU',
      title: 'Desafio 1.1: O Comportamento da Velocidade',
      pos: { x: 0, y: 1.8, z: -22 },
      color: 0x34f5a5,
      question: 'Durante uma expedição em linha reta no Planeta MRU-Zero, o extraterrestre realiza um Movimento Retilíneo Uniforme (MRU). O que acontece com a sua velocidade ao longo do tempo?',
      options: [
        'Aumenta continuamente a cada segundo devido à falta de gravidade.',
        'Permanece constante em módulo, direção e sentido.',
        'Diminui aos poucos até o extraterrestre parar sozinho.',
        'Varia de forma aleatória conforme a distância percorrida.'
      ],
      correctIndex: 1,
      hint: 'Lembre-se do significado da palavra "Uniforme" em MRU: não há aumento nem diminuição da velocidade, e a trajetória é sempre uma linha reta.',
      solution: '<strong>Conceito:</strong> No Movimento Retilíneo Uniforme (MRU), o vetor velocidade mantém-se <strong>constante em módulo (valor), direção e sentido</strong>.<br><strong>Conclusão:</strong> Se o extraterrestre inicia com 4 m/s em linha reta, continuará sempre a <strong>4 m/s</strong>.'
    },
    {
      id: 'n1_q2',
      level: 1,
      isSpecial: false,
      levelLabel: 'NÍVEL 1 • CONHECENDO O MRU',
      title: 'Desafio 1.2: A Aceleração no MRU',
      pos: { x: 0, y: 1.8, z: -34 },
      color: 0x34f5a5,
      question: 'Qual é o valor da aceleração (a) de um extraterrestre ou nave espacial que se desloca em Movimento Retilíneo Uniforme (MRU)?',
      options: [
        'a = 9,8 m/s²',
        'a = 10 m/s²',
        'a = 0 m/s²',
        'Depende da massa do extraterrestre.'
      ],
      correctIndex: 2,
      hint: 'A aceleração mede a variação da velocidade em um intervalo de tempo (a = Δv / Δt). Se a velocidade não muda no MRU, quanto vale Δv?',
      solution: '<strong>Fórmula:</strong> a = Δv / Δt.<br><strong>Substituição:</strong> Como a velocidade é constante no MRU, Δv = 0 m/s.<br><strong>Resultado:</strong> a = 0 / Δt = <strong>0 m/s²</strong>.'
    },
    {
      id: 'n1_q3',
      level: 1,
      isSpecial: false,
      levelLabel: 'NÍVEL 1 • CONHECENDO O MRU',
      title: 'Desafio 1.3: Posição ao Longo do Tempo',
      pos: { x: 0, y: 1.8, z: -46 },
      color: 0x34f5a5,
      question: 'Se um extraterrestre estiver se deslocando em linha reta com velocidade constante de 5 m/s, o que acontecerá com sua posição ao longo do tempo?',
      options: [
        'Sua posição muda igualmente em intervalos de tempo iguais (avança 5 m a cada 1 s).',
        'Sua posição permanece fixa no ponto inicial 0 m.',
        'A cada segundo ele percorre uma distância cada vez maior.',
        'Ele avança 5 m no primeiro segundo e depois desacelera.'
      ],
      correctIndex: 0,
      hint: 'Uma velocidade constante de 5 m/s significa que o deslocamento em cada intervalo de 1 segundo é sempre o mesmo.',
      solution: '<strong>Análise:</strong> Com v = 5 m/s constante:<br>• em t = 1 s → ΔS = 5 m;<br>• em t = 2 s → ΔS = 10 m;<br>• em t = 3 s → ΔS = 15 m.<br><strong>Conclusão:</strong> Em intervalos de tempo iguais, o móvel percorre <strong>distâncias iguais</strong>.'
    },
    {
      id: 'n1_special',
      level: 1,
      isSpecial: true,
      levelLabel: '⭐ MISSÃO ESPECIAL • NÍVEL 1',
      title: 'Missão Especial 1: O Segredo da Inércia Espacial',
      pos: { x: 0, y: 1.8, z: -58 },
      color: 0x38f3ff,
      question: 'Após receber um único impulso inicial no Corredor Alfa, os propulsores do extraterrestre desligam, mas ele continua atravessando os portais 10 m, 20 m, 30 m, 40 m e 50 m sem perder velocidade. Por que isso acontece?',
      options: [
        'Porque o traje espacial puxa o chão invisível para frente.',
        'Porque não há atrito nem força resultante atuando sobre ele; pela inércia, mantém velocidade constante até sofrer uma força externa.',
        'Porque a gravidade do planeta empurra objetos na horizontal.',
        'Porque objetos no espaço só param após percorrer exatamente 50 m.'
      ],
      correctIndex: 1,
      hint: 'Pense nas condições ideais deste planeta (sem atrito e sem gravidade) e no Princípio da Inércia: o que é necessário para alterar a velocidade de um corpo?',
      solution: '<strong>Princípio da Inércia (1ª Lei de Newton):</strong> Na ausência de forças externas resultantes (sem atrito e sem gravidade), um corpo em movimento permanece em <strong>MRU indefinidamente</strong>.<br><strong>Observação:</strong> Somente uma <strong>força externa</strong> (como a Barreira de Parada ou um novo impulso) altera esse estado de movimento!'
    },

    // ======================== NÍVEL 2 ========================
    {
      id: 'n2_q1',
      level: 2,
      isSpecial: false,
      levelLabel: 'NÍVEL 2 • VELOCIDADE E DESLOCAMENTO',
      title: 'Desafio 2.1: Calculando a Velocidade Constante',
      pos: { x: 22, y: 1.8, z: 0 },
      color: 0xd06bff,
      question: 'O extraterrestre percorre 40 metros em 10 segundos ao longo do Corredor Beta, mantendo velocidade constante. Qual é a sua velocidade?',
      options: [
        '2 m/s',
        '4 m/s',
        '30 m/s',
        '400 m/s'
      ],
      correctIndex: 1,
      hint: 'Use a fórmula da velocidade média no MRU: Vm = ΔS / Δt, dividindo o deslocamento (40 m) pelo tempo (10 s).',
      solution: '<strong>Fórmula:</strong> Vm = ΔS / Δt<br><strong>Dados:</strong> ΔS = 40 m e Δt = 10 s<br><strong>Substituição:</strong> Vm = 40 m / 10 s<br><strong>Resultado:</strong> <strong>v = 4 m/s</strong>'
    },
    {
      id: 'n2_q2',
      level: 2,
      isSpecial: false,
      levelLabel: 'NÍVEL 2 • VELOCIDADE E DESLOCAMENTO',
      title: 'Desafio 2.2: Distância Percorrida pela Nave',
      pos: { x: 34, y: 1.8, z: 0 },
      color: 0xd06bff,
      question: 'Uma nave espacial desloca-se em linha reta com velocidade constante de 8 m/s. Qual distância ela percorrerá após 15 segundos?',
      options: [
        '23 m',
        '90 m',
        '120 m',
        '150 m'
      ],
      correctIndex: 2,
      hint: 'Da relação Vm = ΔS / Δt, isolamos o deslocamento multiplicando a velocidade pelo tempo: ΔS = v · Δt.',
      solution: '<strong>Fórmula:</strong> ΔS = v · Δt<br><strong>Dados:</strong> v = 8 m/s e Δt = 15 s<br><strong>Substituição:</strong> ΔS = 8 · 15<br><strong>Resultado:</strong> <strong>ΔS = 120 m</strong>'
    },
    {
      id: 'n2_q3',
      level: 2,
      isSpecial: false,
      levelLabel: 'NÍVEL 2 • VELOCIDADE E DESLOCAMENTO',
      title: 'Desafio 2.3: Posição Final a Partir de S₀',
      pos: { x: 46, y: 1.8, z: 0 },
      color: 0xd06bff,
      question: 'O extraterrestre inicia seu movimento na posição 10 metros e desloca-se com velocidade constante de 5 m/s. Qual será a sua posição após 8 segundos?',
      options: [
        '40 m',
        '45 m',
        '50 m',
        '85 m'
      ],
      correctIndex: 2,
      hint: 'Primeiro calcule o deslocamento ΔS = 5 · 8 = 40 m. Depois, não se esqueça de somar a posição inicial S₀ = 10 m!',
      solution: '<strong>Fórmula:</strong> S = S₀ + v · t<br><strong>Dados:</strong> S₀ = 10 m, v = 5 m/s e t = 8 s<br><strong>Substituição:</strong> S = 10 + 5 · 8 = 10 + 40<br><strong>Resultado:</strong> <strong>S = 50 m</strong>'
    },
    {
      id: 'n2_special',
      level: 2,
      isSpecial: true,
      levelLabel: '⭐ MISSÃO ESPECIAL • NÍVEL 2',
      title: 'Missão Especial 2: Calibração dos Sensores do Corredor',
      pos: { x: 58, y: 1.8, z: 0 },
      color: 0x38f3ff,
      question: 'Uma sonda alienígena precisa atravessar todo o corredor de 0 m até 50 m com velocidade constante de 10 m/s. Quanto tempo ela levará para cruzar o portal de 50 m?',
      options: [
        '2 s',
        '5 s',
        '10 s',
        '500 s'
      ],
      correctIndex: 1,
      hint: 'Se Vm = ΔS / Δt, então podemos isolar o tempo como Δt = ΔS / v. Divida 50 m por 10 m/s.',
      solution: '<strong>Fórmula:</strong> Δt = ΔS / v<br><strong>Dados:</strong> ΔS = 50 m e v = 10 m/s<br><strong>Substituição:</strong> Δt = 50 / 10<br><strong>Resultado:</strong> <strong>Δt = 5 s</strong> (passando pelos portais 10 m, 20 m, 30 m, 40 m e 50 m exatamente em 1 s, 2 s, 3 s, 4 s e 5 s!).',
      labPreset: { s0a: 0, va: 10, compare: false }
    },

    // ======================== NÍVEL 3 ========================
    {
      id: 'n3_q1',
      level: 3,
      isSpecial: false,
      levelLabel: 'NÍVEL 3 • FUNÇÃO HORÁRIA E GRÁFICOS',
      title: 'Desafio 3.1: Aplicando a Função Horária',
      pos: { x: 0, y: 1.8, z: 22 },
      color: 0xffcb47,
      question: 'Um extraterrestre encontra-se inicialmente na posição 20 metros e começa a se deslocar em linha reta com velocidade constante de 4 m/s. Determine sua posição após 10 segundos utilizando a função horária do MRU (S = S₀ + v · t).',
      options: [
        '40 m',
        '50 m',
        '60 m',
        '80 m'
      ],
      correctIndex: 2,
      hint: 'Identifique S₀ = 20 m, v = 4 m/s e t = 10 s. Substitua na equação S = S₀ + v · t, fazendo a multiplicação primeiro.',
      solution: '<strong>Função Horária:</strong> S = S₀ + v · t<br><strong>Dados:</strong> S₀ = 20 m, v = 4 m/s e t = 10 s<br><strong>Substituição:</strong> S = 20 + 4 · 10 = 20 + 40<br><strong>Resultado:</strong> <strong>S = 60 m</strong>',
      labPreset: { s0a: 20, va: 4, compare: false }
    },
    {
      id: 'n3_q2',
      level: 3,
      isSpecial: false,
      type: 'multipart_graph',
      levelLabel: 'NÍVEL 3 • INTERPRETAÇÃO DE GRÁFICO S × t',
      title: 'Desafio 3.2: Analisando o Gráfico Posição × Tempo',
      pos: { x: 0, y: 1.8, z: 34 },
      color: 0xffcb47,
      question: 'Observe o gráfico de posição S (m) em função do tempo t (s) registrado por uma estação espacial no corredor retilíneo e identifique as 4 grandezas abaixo:',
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
      parts: [
        {
          label: '1. Posição inicial (S₀):',
          options: ['0 m', '10 m', '20 m', '50 m'],
          correct: '10 m'
        },
        {
          label: '2. Velocidade constante (v):',
          options: ['2 m/s', '5 m/s', '10 m/s', '-5 m/s'],
          correct: '5 m/s'
        },
        {
          label: '3. Sentido do movimento:',
          options: ['Progressivo (v > 0)', 'Retrógrado (v < 0)', 'Em repouso (v = 0)'],
          correct: 'Progressivo (v > 0)'
        },
        {
          label: '4. Instante em que alcança 40 m:',
          options: ['t = 4 s', 't = 6 s', 't = 8 s', 't = 10 s'],
          correct: 't = 6 s'
        }
      ],
      hint: 'S₀ é o valor onde a reta começa no eixo vertical (t = 0). Para v, faça ΔS/Δt entre dois pontos (ex.: (50 − 10) / (8 − 0)). Reta subindo indica movimento progressivo.',
      solution: '<strong>1) Posição inicial:</strong> Em t = 0 s, a reta corta o eixo S em <strong>S₀ = 10 m</strong>.<br><strong>2) Velocidade:</strong> v = ΔS / Δt = (50 − 10) / (8 − 0) = 40 / 8 = <strong>5 m/s</strong>.<br><strong>3) Sentido:</strong> Como S aumenta com o tempo (v &gt; 0), o movimento é <strong>Progressivo</strong>.<br><strong>4) Instante para S = 40 m:</strong> 40 = 10 + 5 · t ⇒ 5t = 30 ⇒ <strong>t = 6 s</strong>.'
    },
    {
      id: 'n3_q3',
      level: 3,
      isSpecial: false,
      levelLabel: 'NÍVEL 3 • ENCONTRO DE MÓVEIS',
      title: 'Desafio 3.3: Encontro de Duas Naves Espaciais',
      pos: { x: 0, y: 1.8, z: 46 },
      color: 0xffcb47,
      question: 'Duas naves espaciais deslocam-se em linha reta no mesmo sentido: a Nave A parte de S₀A = 0 m com vA = 10 m/s, e a Nave B parte de S₀B = 40 m com vB = 2 m/s. Em que instante e em qual posição elas se encontram?',
      options: [
        'Em t = 4 s, na posição S = 40 m',
        'Em t = 5 s, na posição S = 50 m',
        'Em t = 8 s, na posição S = 56 m',
        'Em t = 10 s, na posição S = 60 m'
      ],
      correctIndex: 1,
      hint: 'Monte a função horária de cada nave: SA = 0 + 10t e SB = 40 + 2t. No encontro, as posições são iguais (SA = SB)!',
      solution: '<strong>Funções horárias:</strong><br>• Nave A: S<sub>A</sub> = 0 + 10 · t<br>• Nave B: S<sub>B</sub> = 40 + 2 · t<br><strong>Condição de encontro (S<sub>A</sub> = S<sub>B</sub>):</strong><br>10t = 40 + 2t ⇒ 8t = 40 ⇒ <strong>t = 5 s</strong><br><strong>Posição do encontro:</strong> S = 10 · 5 = <strong>50 m</strong>.',
      labPreset: { s0a: 0, va: 10, compare: true, s0b: 40, vb: 2 }
    },
    {
      id: 'n3_special',
      level: 3,
      isSpecial: true,
      levelLabel: '⭐ MISSÃO ESPECIAL • NÍVEL 3',
      title: 'Missão Especial 3: Encontro em Sentidos Opostos',
      pos: { x: 0, y: 1.8, z: 58 },
      color: 0x38f3ff,
      question: 'Para concluir a Expedição Espacial, calcule o encontro de duas naves que viajam em sentidos opostos no corredor de 60 m: a Nave A parte de S₀A = 0 m com vA = +4 m/s (progressivo) e a Nave B parte de S₀B = 60 m com vB = −6 m/s (retrógrado). Em que instante e posição ocorre o encontro?',
      options: [
        'Em t = 5 s, na posição S = 20 m',
        'Em t = 6 s, na posição S = 24 m',
        'Em t = 10 s, na posição S = 40 m',
        'Em t = 12 s, na posição S = 30 m'
      ],
      correctIndex: 1,
      hint: 'Escreva SA = 4t e SB = 60 − 6t. Igualando SA = SB, temos 4t = 60 − 6t ⇒ 10t = 60.',
      solution: '<strong>Funções horárias:</strong><br>• Nave A: S<sub>A</sub> = 0 + 4 · t<br>• Nave B: S<sub>B</sub> = 60 − 6 · t<br><strong>No encontro (S<sub>A</sub> = S<sub>B</sub>):</strong><br>4t = 60 − 6t ⇒ 10t = 60 ⇒ <strong>t = 6 s</strong><br><strong>Posição do encontro:</strong> S = 4 · 6 = <strong>24 m</strong> (e 60 − 6·6 = 24 m!).',
      labPreset: { s0a: 0, va: 4, compare: true, s0b: 60, vb: -6 }
    }
  ];

  window.MRUGame.DATA = {
    CORRIDORS,
    PLAQUES,
    CHALLENGES
  };
})();
