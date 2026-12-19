# 🛸 Expedição Espacial – Explorando o Movimento Retilíneo Uniforme (MRU)

Jogo 3D educativo de Física para navegador (computadores, celulares e tablets), no qual um extraterrestre explora um planeta sem gravidade e sem atrito para aprender e experimentar o **Movimento Retilíneo Uniforme (MRU)** ($V_m = \Delta S / \Delta t$ e $S = S_0 + v \cdot t$).

---

## Parte 1 — Envio Silencioso para o Google Forms (`/formResponse`)

Os alunos informam **Nome completo** e **Turma** na tela inicial. **Somente após concluir todos os 12/12 desafios** (3 níveis + Missões Especiais), o botão **📤 Enviar** é liberado no topo da tela e na tela de conclusão.

Ao clicar em **Enviar e Registrar**, o jogo dispara um `POST` silencioso em segundo plano direto para o endpoint `/formResponse` do seu Google Forms — **sem abrir o formulário para o aluno** — gravando automaticamente uma nova linha na planilha vinculada e exibindo apenas **"✅ Dados registrados com sucesso!"**.

### Como configurar seu Google Forms em 2 minutos
1. Crie um formulário em [forms.new](https://forms.new) com **6 perguntas de Resposta Curta** nesta ordem:
   1. `Nome do Aluno`
   2. `Turma`
   3. `Pontuação`
   4. `Desafios Concluídos`
   5. `Detalhes da Exploração`
   6. `Código Verificador`
2. Na aba **Configurações → Respostas**, deixe **"Limitar a 1 resposta"** **DESATIVADO** e **"Coletar endereços de e-mail"** como **Não coletar**.
3. Na aba **Respostas**, clique em **Link para as Planilhas** para visualizar tudo em tempo real no Google Sheets.
4. No topo direito do Forms, clique nos **3 pontinhos (⋮)** → **"Preencher formulário automaticamente"**, preencha qualquer texto nos 6 campos, clique em **Gerar link** e **Copiar link**.
5. Abra `configurar-professor.html`, cole o link copiado e clique em **✨ Extrair IDs Automaticamente**.
6. Teste com o botão **🧪 Testar envio silencioso (`/formResponse`)** e substitua o objeto `GOOGLE_FORMS_CONFIG` em `js/forms.js` pelo bloco gerado.

### Como conferir se a pontuação é autêntica?
Abra `configurar-professor.html` (seções 2 ou 3), cole as linhas da planilha do Google Sheets e clique em **Validar**. O código verificador (`MRU-XXXX-XXXX`) garante que os dados não foram adulterados manualmente.

---

## Parte 2 — Como publicar gratuitamente no GitHub Pages

O jogo é **100% estático** (não exige build nem servidor), já inclui `.nojekyll` e carrega uma cópia local do Three.js (`vendor/three.module.min.js`) no GitHub Pages para funcionar mesmo em redes escolares que bloqueiam CDNs externas.

### Opção fácil (direto pelo site do GitHub, sem usar comandos)
1. Acesse [github.com](https://github.com) e crie uma conta gratuita (se ainda não tiver).
2. Clique em **New** (Novo repositório), dê o nome `expedicao-espacial-mru`, deixe como **Public** e clique em **Create repository**.
3. Na tela do repositório criado, clique em **"uploading an existing file"**.
4. Arraste **todos os arquivos e pastas** de dentro de `expedicao-espacial-mru`:
   - `index.html`
   - `configurar-professor.html`
   - `.nojekyll`
   - `README.md`
   - pastas `css/`, `js/` e `vendor/`
5. Clique em **Commit changes**.
6. Vá em **Settings** → **Pages** (no menu lateral esquerdo).
7. Em **Build and deployment → Branch**, selecione **`main`** e pasta **`/ (root)`**, depois clique em **Save**.
8. Aguarde ~1 minuto e seu link público aparecerá no topo da página:
   ```text
   https://SEU-USUARIO.github.io/expedicao-espacial-mru/
   ```
9. Compartilhe esse link no Google Sala de Aula, WhatsApp ou QR Code!

---

## Executar localmente (opcional)
- **Direto no navegador:** abra `index.html` (ou `configurar-professor.html`).
- **Ou com servidor local Python:**
  ```powershell
  python -m http.server 8765
  ```
  Acesse `http://localhost:8765` (jogo) ou `http://localhost:8765/configurar-professor.html` (painel do professor).
