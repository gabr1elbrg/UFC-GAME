# UFC Manager

Site estático (sem servidor, sem dependências) para **gestão manual** de cards, rankings, P4P e calendário do UFC, usando o roster final do **EA Sports UFC 4** (todas as atualizações oficiais até o fim do suporte) **+ os 22 lutadores sugeridos como CAF**.

Você insere os resultados manualmente; o site atualiza rankings por divisão, P4P, pontos, descanso, calendário e a nomenclatura automática dos cards. **Não há simulação de lutas.**

## Arquivos
- `index.html` — estrutura da página
- `style.css` — tema escuro mobile-first (vermelho/dourado, estilo Fight Pass)
- `roster.js` — **base de dados editável** (roster, campeões, divisões, fórmula P4P, contadores)
- `app.js` — toda a lógica (pontos, P4P, descanso, cards, resultados, CRUD, persistência)

## Publicar no GitHub Pages
1. Crie um repositório no GitHub (ex.: `ufc-manager`).
2. Envie **estes 4 arquivos** (`index.html`, `style.css`, `roster.js`, `app.js`) para a raiz do repositório:
   ```bash
   git init
   git add index.html style.css roster.js app.js
   git commit -m "UFC Manager"
   git branch -M main
   git remote add origin https://github.com/SEU_USUARIO/ufc-manager.git
   git push -u origin main
   ```
3. No GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `/ (root)` → Save**.
4. Em ~1 minuto o site fica disponível em `https://SEU_USUARIO.github.io/ufc-manager/`.

> Também funciona abrindo o `index.html` direto no navegador (duplo clique), sem servidor.

## Persistência / Backup
- Tudo é salvo automaticamente no **localStorage** do navegador. Fechar e reabrir mantém o estado.
- Botão ⚙️ (topo) → **Exportar dados (JSON)** / **Importar dados (JSON)** para backup manual.
- **Resetar tudo** volta ao roster inicial.
- Atenção: o localStorage é por navegador/dispositivo. Para levar o progresso a outro aparelho, use Exportar/Importar.

## Como usar
1. **Calendário**: comece em 01/01/2026. Use "Avançar 1 semana" ou "Até o próximo evento".
2. **Cards**: "Criar novo card", escolha a data e 5–6 lutas (só lutadores elegíveis). O site sugere o tipo/nome:
   - 🏆 luta de cinturão **ou** popularidade média ≥ 80 → **UFC [número]** (sequencial a partir de 300)
   - média 65–79 → **UFC on ESPN [número]**
   - média < 65 → **UFC Fight Night [número/local]**
   - Você pode editar nome/tipo manualmente.
3. Avance o tempo até a data do card → ele fica "Aguardando resultados".
4. **Inserir resultados**: vencedor (ou empate), método, round/tempo. O site atualiza cartel, pontos, ranking, P4P, sequência e descanso.
5. **Lutadores**: busque, veja a ficha, **adicione** novos lutadores, **troque de divisão**, edite ou remova.

## Regras implementadas
- **Pontos**: vitória +3; KO/finalização +2; decisão unânime +1; dividida +0.5; empate +0.5 cada; upset (vencedor abaixo no ranking) + diferença×0.5.
- **Inatividade**: >6 meses sem lutar → −1 ponto/mês adicional (mínimo 0).
- **Ranking**: campeão = 0; desafiantes 1–15 por pontos (empate → sequência → luta mais recente). 3 derrotas seguidas → fora do top 15.
- **Cinturão**: o campeão só perde o cinturão se perder a luta.
- **P4P** (editável em `roster.js`): `(pontos×2) + (rating×0.5) + (pop×0.3) + (vitórias s/ top5×5) + (campeão +10)`.
- **Descanso**: mínimo de 3 meses simulados; o site bloqueia escalar quem não descansou.

## Editar o roster
Abra `roster.js`. Cada linha é `[nome, rating, popularidade, vitórias, derrotas, empates]`.
`UFC_CHAMPIONS` define o campeão inicial de cada divisão. `UFC_CONFIG` guarda datas, descanso, contadores e a fórmula P4P.
Ou edite tudo pela aba **Lutadores** no próprio site.
