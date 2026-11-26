import { RenderMode, ServerRoute } from '@angular/ssr';

/**
 * Telas de /admin e /client sao renderizadas apenas no navegador.
 *
 * Todo o conteudo delas depende de quem esta logado, e o token fica no
 * localStorage -- que nao existe no servidor. Renderizando no servidor, as
 * requisicoes saiam sem Authorization, o Core respondia 401 e o HTML entregue
 * mostrava "voce ainda nao possui agendamentos" por um instante, antes de o
 * navegador buscar os dados de verdade. Um servidor sem sessao nao tem como
 * renderizar uma pagina que e inteiramente da sessao.
 *
 * As telas publicas (login e cadastro) continuam pre-renderizadas: elas sao
 * iguais para todo mundo, e ai o SSR da ganho real de tempo de carregamento.
 */
export const serverRoutes: ServerRoute[] = [
  {
    path: 'admin/**',
    renderMode: RenderMode.Client
  },
  {
    path: 'client/**',
    renderMode: RenderMode.Client
  },
  {
    path: '**',
    renderMode: RenderMode.Prerender
  }
];
