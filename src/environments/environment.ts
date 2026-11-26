// O endereco dos back-ends e derivado de onde a pagina foi aberta, e nao fixo
// em "localhost".
//
// Sem isto, abrir o sistema de outro aparelho (celular, notebook do colega)
// carregava a tela de login, mas toda requisicao ia para o localhost DE QUEM
// ABRIU -- porque esse nome e resolvido no navegador do visitante, nao nesta
// maquina. A tela aparecia e nada funcionava.
//
// Derivando o host, o mesmo build funciona em http://localhost:4200 e em
// http://192.168.5.24:4200 sem editar nada, e continua funcionando quando o
// IP da maquina muda de rede.
//
// No SSR o window nao existe, e ai cai em localhost de proposito: o servidor
// de renderizacao roda na mesma maquina que as duas APIs.
const host =
  typeof window !== 'undefined' && window.location?.hostname
    ? window.location.hostname
    : 'localhost';

export const environment = {
  production: false,
  apiUrl: `http://${host}:8080/api`,
  authUrl: `http://${host}:8081/api/auth`,
};
