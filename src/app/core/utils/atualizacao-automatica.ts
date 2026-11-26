import { DestroyRef, NgZone } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';

/** De quanto em quanto tempo as telas reperguntam ao servidor. */
export const INTERVALO_ATUALIZACAO_MS = 20_000;

/**
 * Repete `acao` a cada `intervaloMs` enquanto a tela estiver aberta.
 *
 * Existe porque quem muda o status de um agendamento e o dono, no painel dele:
 * sem reperguntar, o cliente continuava vendo "Pendente" depois de o corte ja
 * ter sido confirmado, e so descobria dando F5.
 *
 * O timer roda FORA da zona do Angular de proposito. Um interval que nunca
 * termina mantem a zona permanentemente ocupada, e ai o `fixture.whenStable()`
 * dos testes nunca resolve -- ao colocar o timer dentro da zona, os quatro
 * testes do painel passaram a estourar o limite de 5 s.
 *
 * Mas a acao volta a rodar DENTRO da zona (`zone.run`). Sem isso, a resposta
 * da API chegaria fora da zona, nao dispararia deteccao de mudanca e a tela
 * nao se atualizaria -- justamente o problema que se queria resolver.
 *
 * O `takeUntilDestroyed` cancela a repeticao quando o componente e destruido,
 * para nao continuar chamando a API depois de o usuario sair da tela.
 */
export function atualizarPeriodicamente(
  zone: NgZone,
  destroyRef: DestroyRef,
  acao: () => void,
  intervaloMs = INTERVALO_ATUALIZACAO_MS,
): void {
  zone.runOutsideAngular(() => {
    interval(intervaloMs)
      .pipe(takeUntilDestroyed(destroyRef))
      .subscribe(() => zone.run(acao));
  });
}
