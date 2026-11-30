# 00Bet

Extensão Manifest V3 para bloquear sites de apostas. A lista fixa é distribuída
com a extensão; os domínios personalizados, a opção de ativação e os contadores
ficam salvos localmente com `chrome.storage.local`.

## Recursos

- Ativar ou desativar todos os bloqueios pelo popup.
- Bloqueio de sites da lista fixa e de domínios adicionados pelo usuário.
- Remoção dos domínios personalizados pelo popup.
- Contador total e por site de tentativas bloqueadas.
- Página própria de aviso no lugar da página padrão do navegador.

## Instalação para desenvolvimento

1. Abra `chrome://extensions` no Google Chrome.
2. Ative o **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação** e selecione a pasta do projeto.
4. Abra o popup pelo ícone da extensão para gerenciar os sites.

Os contadores começam a ser registrados após instalar ou recarregar a extensão.
Os dados não são enviados a um servidor.

## Lista fixa

`rules.json` contém as regras declarativas fixas. A lista compartilhada em
`fixed-sites.js` é usada pelo service worker para contabilização e pelo popup
para exibição. Mantenha `rules.json` e `fixed-sites.js` sincronizados ao alterar
os sites fixos.
