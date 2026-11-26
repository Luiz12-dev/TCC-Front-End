import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

/** O login e o cadastro respondem 401/403 por credencial errada, nao por sessao expirada. */
const ROTAS_PUBLICAS_DE_AUTH = ['/login', '/register'];

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const toast = inject(ToastService);
  // Mesma protecao que os guards em core/guards/auth.guard.ts usam: o que
  // depende da sessao do usuario so pode ser decidido no navegador.
  const ehNavegador = isPlatformBrowser(inject(PLATFORM_ID));

  const token = authService.getToken();

  // Cabeçalhos que desarmam as telas de aviso do ngrok e do localtunnel,
  // usados nas demonstrações remotas.
  let headers = req.headers
    .set('ngrok-skip-browser-warning', 'true')
    .set('Bypass-Tunnel-Reminder', 'true');

  if (token) {
    headers = headers.set('Authorization', `Bearer ${token}`);
  }

  return next(req.clone({ headers })).pipe(
    catchError((erro: HttpErrorResponse) => {
      const ehRotaDeAuth = ROTAS_PUBLICAS_DE_AUTH.some(r => req.url.includes(r));

      // Sem este bloco, um token expirado deixava a tela renderizar o estado
      // vazio ("Você ainda não possui agendamentos") como se os dados tivessem
      // sumido, enquanto a UI continuava se achando logada.
      //
      // O ehNavegador e obrigatorio. No SSR o app renderiza no servidor, onde
      // localStorage nao existe: toda requisicao sai sem Authorization e o Core
      // responde 401. Sem esta condicao, o interceptor navegava para o login
      // durante a renderizacao e o navegador recebia a tela de login ja
      // montada -- ou seja, todo F5 numa tela protegida derrubava a sessao,
      // mesmo com o token valido guardado. O 401 visto no servidor nao diz
      // nada sobre a sessao de quem esta acessando.
      if (erro.status === 401 && !ehRotaDeAuth && ehNavegador) {
        authService.clearSession();
        toast.warning('Sua sessão expirou. Faça login novamente.');
        router.navigate(['/auth/login']);
      }

      return throwError(() => erro);
    })
  );
};
