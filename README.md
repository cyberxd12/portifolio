# Portfólio - Luiz Felipe Amorim Santos

![Capa do portfólio](public/og-backend.png)

Portfólio profissional de **Luiz Felipe Amorim Santos**, desenvolvedor back-end
e estudante de Engenharia de Software com foco em automação de processos,
integração de APIs REST e infraestrutura de TI.

## Site

Depois de ativar o GitHub Pages, o portfólio ficará disponível em:

**https://cyberxd12.github.io/portfolio/**

## Tecnologias

- HTML5
- CSS3
- design responsivo
- GitHub Pages

O projeto é totalmente estático e não exige instalação de dependências,
servidor ou processo de build.

## Projetos destacados

| Projeto | Descrição | Tecnologias |
| --- | --- | --- |
| [ClinicCall](https://github.com/cyberxd12/ClinicCall) | Chamados em tempo real para uma clínica pela rede local | Python, WebSockets, LAN |
| [Scanner de Impacto](https://github.com/cyberxd12/scanner-de-impacto) | Leitura de códigos de barras e consulta à Open Food Facts | JavaScript, REST API |
| [Sistema da Guilda](https://github.com/cyberxd12/tcc-logica/tree/main/sgg/sgg) | Estruturas de dados e gerenciamento de memória em C | C, Makefile |
| [Match de Vagas](https://github.com/cyberxd12/Match-de-Vagas-com-IA-Local) | Compara currículo e vaga e calcula a aderência | JavaScript, HTML, CSS |

## Estrutura

```text
portfolio/
├── index.html
├── styles.css
├── public/
│   ├── favicon.svg
│   └── og-backend.png
├── .nojekyll
└── README.md
```

## Executar localmente

Abra o arquivo `index.html` no navegador. Se preferir usar um servidor local:

```bash
python3 -m http.server 8000
```

Depois acesse `http://localhost:8000`.

## Publicar no GitHub Pages

1. Crie um repositório público chamado `portfolio`.
2. Envie os arquivos deste projeto para a branch `main`.
3. No repositório, abra **Settings > Pages**.
4. Em **Source**, selecione **Deploy from a branch**.
5. Escolha a branch `main`, a pasta `/(root)` e clique em **Save**.

Após a publicação, o endereço será
`https://cyberxd12.github.io/portfolio/`.

## Enviar pelo terminal

Execute estes comandos dentro da pasta extraída do projeto:

```bash
git init
git add .
git commit -m "Publica portfolio"
git branch -M main
git remote add origin https://github.com/cyberxd12/portfolio.git
git push -u origin main
```

## Contato

- [GitHub](https://github.com/cyberxd12)
- [LinkedIn](https://www.linkedin.com/in/luizfelipe-1978ba194/)
- [E-mail](mailto:luizfelipe122724@gmail.com)
