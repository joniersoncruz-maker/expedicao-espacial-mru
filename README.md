# 👽 Expedição Espacial – Movimento Retilíneo Uniforme (MRU)

Jogo 3D educativo de Física para navegador (computadores, celulares e tablets), no qual um personagem **Extraterrestre** caminha, corre, pula e explora um **planeta desconhecido semelhante a Marte** para aprender e praticar **Movimento Retilíneo Uniforme (MRU)** ($V_m = \Delta S / \Delta t$, $S = S_0 + v \cdot t$ e gráficos $S \times t$).

---

## Dinâmica do Jogo (Nível Único • 9 Desafios)

- **Exploração livre em Marte 3D:** caminhe (`WASD`/Setas), corra (`Shift`), pule (`Espaço`) e gire a câmera 360° (mouse ou toque), com mini-mapa planetário e controles virtuais para celulares/tablets.
- **5 Placas Informativas:** abrem automaticamente ao entrar nos anéis azuis no chão.
- **3 Estações Práticas de Esteira Horizontal (MRU):** distribuídas pelo planeta (100 m em 10 s, 60 m em 5 s e 120 m em 15 s, com marcações a cada 10 m a partir de 0 m). O estudante posiciona o bloco retangular em $S_0$ e escolhe a velocidade (**Lenta 2 m/s**, **Média 4 m/s** ou **Rápida 8 m/s**) para chegar exatamente ao final da esteira — ganha integralmente os pontos se acertar, ou perde pontos se parar antes ou ultrapassar e cair da esteira. Todos os testes ficam registrados no Caderno de Física.
- **9 Placas de Desafio (Nível Único):** espalhadas pelo planeta marciano; cada uma exige visualizar a **Resolução Comentada** antes de prosseguir e fica dourada (`✓ Concluído`) após resolvida.
- **Caderno de Física + Simulador S × t:** fórmulas, características do MRU, simulador interativo de $S = S_0 + v \cdot t$ com gráfico ao vivo e diário de exploração.
- **Cronômetro Real de Atividade:** inicia automaticamente após o aluno informar **Nome completo e Turma** e congela no instante exato em que conclui os **9/9 desafios**.
- **Envio Silencioso para o Google Forms (`/formResponse`):** já pré-configurado em `src/config/forms.js`, grava direto na planilha sem abrir o formulário para o aluno e inclui código verificador antifraude (`MRU-XXXX-XXXX`).

---

## Publicar Gratuitamente no GitHub Pages

O jogo é 100% estático (já inclui `.nojekyll` e cópia local do Three.js em `vendor/three.module.min.js`):

1. Crie um repositório **Public** em [github.com](https://github.com) chamado `expedicao-espacial-mru`.
2. Clique em **"uploading an existing file"** e arraste **todos os itens de dentro da pasta**:
   - `index.html`, `styles.css`, `configurar-professor.html`, `.nojekyll`, `README.md`
   - pastas `src/` e `vendor/`
3. Clique em **Commit changes**.
4. Vá em **Settings → Pages → Branch: `main` (`/root`) → Save**.
5. Aguarde ~1 minuto e acesse:
   ```text
   https://SEU-USUARIO.github.io/expedicao-espacial-mru/
   ```

## Executar localmente
```powershell
python -m http.server 8080
```
Acesse `http://localhost:8080` (jogo) ou `http://localhost:8080/configurar-professor.html` (ferramenta do professor).
