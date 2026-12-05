# Conecta Elétron

Protótipo acadêmico para o aprendizado de Eletrônica por meio de situações-problema. Estudantes respondem questões e acompanham seu desempenho, professores gerenciam questões e corrigem respostas dissertativas, e administradores gerenciam os perfis de acesso.

O projeto usa HTML, CSS e JavaScript puro. Os dados da demonstração ficam no navegador, no `localStorage`.

## Executar localmente

Na raiz do projeto, execute com Python instalado:

```powershell
python -m http.server 5500
```

Abra [localhost:5500](http://localhost:5500) no navegador. No VS Code, você também pode abrir o `index.html` com a extensão Live Server.

## Organização

- `index.html` e `css/` contêm a página de entrada e os estilos.
- `js/app.js` reúne login, cadastro, conta e navegação compartilhada. Os painéis ficam em `js/student.js`, `js/teacher.js` e `js/admin.js`.
- `js/storage.js` acessa e persiste os dados locais.
- `materials/`, `tests/` e `docs/` contêm os materiais didáticos, os testes e a documentação.

Consulte o [guia completo](docs/README.md) para ver as contas de demonstração, os comandos de teste e as instruções de hospedagem.
