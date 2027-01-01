# PDF Simples

Editor de PDF que funciona diretamente no navegador, sem servidor e sem enviar os documentos para uma API.

## Recursos
- Abrir um PDF e juntar outros PDFs.
- Adicionar texto, desenhar e inserir imagens.
- Editar visualmente trechos de texto detectados no PDF.
- Reordenar e excluir páginas.
- Baixar o PDF resultante.

## Estrutura
```text
pdf-simples-project/
├── index.html
├── README.md
└── assets/
    ├── css/
    │   └── style.css
    ├── js/
    │   └── app.js
    └── vendor/
        ├── pdf.min.js
        ├── pdf.worker.min.js
        └── pdf-lib.min.js
```

## Executar localmente
Abra `index.html` em um navegador moderno. Para um teste mais fiel ao ambiente publicado, use um servidor estático local.

## Publicar no GitHub e Netlify
1. Envie todo o conteúdo desta pasta para a raiz de um repositório GitHub.
2. No Netlify, escolha **Add new site → Import an existing project** e conecte o repositório.
3. Configure **Build command** vazio e **Publish directory** como `.` (raiz).
4. Publique. Não é necessário build ou backend.

## Observações
- Os PDFs são processados localmente no navegador.
- Bibliotecas de terceiros estão em `assets/vendor/`; seus avisos de licença originais foram mantidos nos arquivos.
- Em telas estreitas, a barra de ferramentas reorganiza os controles e as páginas podem ser roladas horizontalmente quando forem maiores que a tela.

## Melhorias

Projeto em constante evolução, recebendo melhorias e novas funcionalidades.

## Objetivo do projeto

Facilitar a edição de arquivos PDF, oferecendo recursos práticos para os usuários.
